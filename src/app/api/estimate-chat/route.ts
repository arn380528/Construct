/**
 * POST /api/estimate-chat
 *
 * One chat turn with Gemini for estimate generation.
 * Server-side only — auth via supabase.auth.getUser().
 */
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createClient as createJSClient } from '@supabase/supabase-js';
import { getGeminiClient, GEMINI_MODEL, GEMINI_FALLBACK_MODELS } from '@/lib/ai/gemini-client';
import { GeminiEstimateResponseSchema, geminiResponseSchemaObject } from '@/lib/ai/estimate-schema';
import { buildSystemPrompt, buildUserMessage } from '@/lib/ai/estimate-prompt';
import { getRateRowsForCategory, validateLineItems } from '@/lib/ai/rate-lookup';
import { computeEstimate } from '@/lib/ai/compute-estimate';
import type { FormSchema } from '@/lib/forms/schema-types';

const MAX_TURNS = 20;

interface ChatTurn {
  role: 'assistant' | 'user';
  content: string;
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    // 1. Auth
    const authHeader = request.headers.get('Authorization');
    let user;
    let supabase;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '');
      supabase = createJSClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          global: {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        }
      );
      const { data, error: authError } = await supabase.auth.getUser(token);
      user = data?.user;
      if (authError || !user) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }
    } else {
      supabase = await createClient();
      const { data, error: authError } = await supabase.auth.getUser();
      user = data?.user;
      if (authError || !user) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }
    }

    // 2. Parse body
    const body = await request.json();
    const tenderId = body.tenderId as string;
    let userMessage = body.userMessage as string | undefined;

    // Support mobile / chat payloads formatted as message or messages array
    if (!userMessage && typeof body.message === 'string') {
      userMessage = body.message;
    } else if (!userMessage && Array.isArray(body.messages) && body.messages.length > 0) {
      const last = body.messages[body.messages.length - 1];
      userMessage = typeof last === 'string' ? last : (last?.content || undefined);
    }

    if (!tenderId) {
      return NextResponse.json({ error: 'tenderId is required' }, { status: 400 });
    }

    // 3. Load tender — must belong to this user and be draft
    const { data: tender, error: tenderError } = await supabase
      .from('tenders')
      .select('*, categories(id, name, form_schema)')
      .eq('id', tenderId)
      .single();

    if (tenderError || !tender) {
      return NextResponse.json({ error: 'Tender not found' }, { status: 404 });
    }

    if (tender.client_id !== user.id) {
      return NextResponse.json({ error: 'Not your tender' }, { status: 403 });
    }

    if (tender.status !== 'draft') {
      return NextResponse.json({ error: 'Tender is not a draft' }, { status: 409 });
    }

    const category = tender.categories as unknown as {
      id: string;
      name: string;
      form_schema: FormSchema;
    };

    // 4. Load existing estimate (for transcript continuity)
    const { data: existingEstimate } = await supabase
      .from('estimates')
      .select('*')
      .eq('tender_id', tenderId)
      .single();

    const chatTranscript: ChatTurn[] = (existingEstimate?.chat_transcript as ChatTurn[]) || [];

    // Rate limit: max turns per tender
    if (chatTranscript.length >= MAX_TURNS * 2) {
      return NextResponse.json(
        {
          error: `Maximum ${MAX_TURNS} exchanges reached. Please adjust your answers manually or edit the estimate directly.`,
        },
        { status: 429 }
      );
    }

    // 5. Fetch rate rows
    const city = tender.city || 'Nagpur';
    const rateRows = await getRateRowsForCategory(category.id, city);

    // Fall back to Nagpur rates if city-specific rates not found
    const effectiveRateRows =
      rateRows.length > 0 ? rateRows : await getRateRowsForCategory(category.id, 'Nagpur');

    if (effectiveRateRows.length === 0) {
      return NextResponse.json(
        { error: 'No rate data available for this category. Please contact support.' },
        { status: 500 }
      );
    }

    // 6. Build prompt
    const details = (tender.details || {}) as Record<string, unknown>;
    const systemPrompt = buildSystemPrompt(
      category.name,
      category.form_schema,
      details,
      effectiveRateRows,
      chatTranscript
    );
    const userMsg = buildUserMessage(userMessage);

    // 7. Call Gemini with model fallbacks
    const client = getGeminiClient();
    const modelsToTry = [GEMINI_MODEL, ...GEMINI_FALLBACK_MODELS];

    let geminiResponse;
    let lastError: unknown = null;

    for (const modelName of modelsToTry) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await client.models.generateContent({
            model: modelName,
            contents: userMsg,
            config: {
              systemInstruction: attempt === 0
                ? systemPrompt
                : systemPrompt + '\n\nIMPORTANT: Return ONLY valid JSON matching the schema. No markdown, no code fences.',
              responseMimeType: 'application/json',
              responseSchema: geminiResponseSchemaObject,
            },
          });

          const text = response.text ?? '';
          const parsed = JSON.parse(text);
          geminiResponse = GeminiEstimateResponseSchema.safeParse(parsed);

          if (geminiResponse.success) break;

          console.warn(`Gemini response parse failed (${modelName}, attempt ${attempt + 1}):`, geminiResponse.error.issues);
        } catch (err) {
          lastError = err;
          console.error(`Gemini call failed (${modelName}, attempt ${attempt + 1}):`, err);
        }
      }

      if (geminiResponse?.success) break;
    }

    if (!geminiResponse?.success) {
      console.error('All Gemini attempts failed. Last error:', lastError);
      return NextResponse.json(
        { error: 'Estimate assistant is temporarily unavailable. Please try again later.' },
        { status: 502 }
      );
    }

    const result = geminiResponse.data;

    // 8. Handle need_more_info
    if (result.status === 'need_more_info') {
      // Append turn to transcript
      const updatedTranscript: ChatTurn[] = [
        ...chatTranscript,
        ...(userMessage ? [{ role: 'user' as const, content: userMessage }] : []),
        { role: 'assistant' as const, content: result.questions.join('\n') },
      ];

      // Upsert estimates row
      if (existingEstimate) {
        await supabase
          .from('estimates')
          .update({ chat_transcript: updatedTranscript })
          .eq('id', existingEstimate.id);
      } else {
        await supabase.from('estimates').insert({
          tender_id: tenderId,
          chat_transcript: updatedTranscript,
        });
      }

      return NextResponse.json({
        status: 'need_more_info',
        questions: result.questions,
      });
    }

    // 9. Status === 'ready' — validate + compute
    const { valid, dropped } = validateLineItems(result.line_items, effectiveRateRows);

    if (dropped.length > 0) {
      console.warn(`Dropped ${dropped.length} invalid rate_table_ids from Gemini response`);
    }

    const computed = computeEstimate(valid, result.milestones);

    // Append turn to transcript
    const updatedTranscript: ChatTurn[] = [
      ...chatTranscript,
      ...(userMessage ? [{ role: 'user' as const, content: userMessage }] : []),
      { role: 'assistant' as const, content: 'Estimate ready.' },
    ];

    // Build line_items JSON for storage
    const lineItemsJson = computed.lineItems.map((li) => ({
      rate_table_id: li.rate_table_id,
      item_name: li.item_name,
      unit: li.unit,
      quantity: li.quantity,
      rationale: li.rationale,
      rate_min: li.rate_min,
      rate_max: li.rate_max,
      line_total_min: li.line_total_min,
      line_total_max: li.line_total_max,
    }));

    const milestonesJson = computed.milestones.map((m) => ({
      title: m.title,
      percentage: m.percentage,
      amount_min: m.amount_min,
      amount_max: m.amount_max,
    }));

    // Upsert estimate
    const estimateData = {
      tender_id: tenderId,
      chat_transcript: updatedTranscript,
      line_items: lineItemsJson,
      assumptions: result.assumptions,
      milestones: milestonesJson,
      total_min: computed.totalMin,
      total_max: computed.totalMax,
      duration_days: result.duration_days_max || result.duration_days_min || null,
    };

    if (existingEstimate) {
      await supabase
        .from('estimates')
        .update(estimateData)
        .eq('id', existingEstimate.id);
    } else {
      await supabase.from('estimates').insert(estimateData);
    }

    return NextResponse.json({
      status: 'ready',
      estimate_range: [computed.totalMin, computed.totalMax],
      estimate: {
        lineItems: computed.lineItems,
        subtotalMin: computed.subtotalMin,
        subtotalMax: computed.subtotalMax,
        contingencyMin: computed.contingencyMin,
        contingencyMax: computed.contingencyMax,
        contingencyPct: computed.contingencyPct,
        totalMin: computed.totalMin,
        totalMax: computed.totalMax,
        milestones: computed.milestones,
        assumptions: result.assumptions,
        durationDaysMin: result.duration_days_min,
        durationDaysMax: result.duration_days_max,
      },
    });
  } catch (err) {
    console.error('Estimate chat route error:', err);
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
