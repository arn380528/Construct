import { createClient } from '@/lib/supabase/server';
import { createClient as createJSClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { getGeminiClient, GEMINI_MODEL, GEMINI_FALLBACK_MODELS } from '@/lib/ai/gemini-client';
import { AgreementDraftSchema } from '@/lib/ai/agreement-schema';
import { buildAgreementPrompt } from '@/lib/ai/agreement-prompt';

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

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('Authorization');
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
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    } else {
      supabase = await createClient();
      const { data } = await supabase.auth.getUser();
      user = data?.user;
      if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    const { tenderId } = await req.json();
    if (!tenderId) {
      return NextResponse.json({ error: 'tenderId is required' }, { status: 400 });
    }

    // 1. Fetch Tender + verify ownership & status
    const { data: tender, error: tenderErr } = await supabase
      .from('tenders')
      .select('*, categories(name), client:profiles!tenders_client_id_fkey(full_name)')
      .eq('id', tenderId)
      .single();

    if (tenderErr || !tender) {
      return NextResponse.json({ error: 'Tender not found' }, { status: 404 });
    }

    if (tender.client_id !== user.id) {
      return NextResponse.json({ error: 'Not authorized to draft agreement for this tender' }, { status: 403 });
    }

    if (tender.status !== 'awarded' || !tender.awarded_bid_id) {
      return NextResponse.json({ error: 'Tender is not awarded' }, { status: 400 });
    }

    // 2. Check if an agreement already exists
    const { data: existingAgreement } = await supabase
      .from('agreements')
      .select('id')
      .eq('bid_id', tender.awarded_bid_id)
      .maybeSingle();

    if (existingAgreement) {
      return NextResponse.json({ error: 'An agreement already exists for this bid' }, { status: 400 });
    }

    // 3. Fetch Bid
    const { data: bid } = await supabase
      .from('bids')
      .select('*, contractor:profiles!bids_contractor_id_fkey(full_name, company_name)')
      .eq('id', tender.awarded_bid_id)
      .single();

    if (!bid) {
      return NextResponse.json({ error: 'Bid not found' }, { status: 404 });
    }

    // 4. Fetch Chat Context (last 50 messages)
    const { data: messages } = await supabase
      .from('messages')
      .select('*')
      .eq('bid_id', tender.awarded_bid_id)
      .order('created_at', { ascending: false })
      .limit(50);
    
    // Reverse to chronological order
    const chronologicalMessages = messages ? messages.reverse() : [];

    // 5. Generate with Gemini
    const client = getGeminiClient();
    const clientName = tender.client?.full_name || 'Client';
    const contractorName = bid.contractor?.company_name || bid.contractor?.full_name || 'Contractor';

    const prompt = buildAgreementPrompt(tender, bid, chronologicalMessages, clientName, contractorName);
    const modelsToTry = [GEMINI_MODEL, ...GEMINI_FALLBACK_MODELS];

    let rawText = '';
    let lastAiErr: unknown = null;

    for (const modelName of modelsToTry) {
      try {
        const result = await client.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        });
        rawText = result.text ?? '';
        if (rawText) break;
      } catch (aiErr) {
        lastAiErr = aiErr;
        console.error(`Gemini agreement generation error (${modelName}):`, aiErr);
      }
    }

    if (!rawText) {
      console.error('All Gemini agreement generation attempts failed:', lastAiErr);
      return NextResponse.json({ error: 'Failed to generate agreement draft via AI' }, { status: 502 });
    }

    // Parse and validate the JSON
    let parsedJson;
    try {
      parsedJson = JSON.parse(rawText);
    } catch (parseErr) {
      console.error('Failed to parse AI output:', rawText);
      return NextResponse.json({ error: 'AI returned invalid JSON' }, { status: 502 });
    }

    const validation = AgreementDraftSchema.safeParse(parsedJson);
    if (!validation.success) {
      console.error('AI output failed schema validation:', validation.error);
      return NextResponse.json({ error: 'AI output format was invalid' }, { status: 502 });
    }

    const draft = validation.data;

    // 6. Insert Draft into Agreements
    const { data: insertedAgreement, error: insertErr } = await supabase
      .from('agreements')
      .insert({
        tender_id: tenderId,
        bid_id: tender.awarded_bid_id,
        work_terms: draft.work_terms,
        finance_terms: draft.finance_terms,
        total_amount: draft.total_amount,
        status: 'draft',
      })
      .select()
      .single();

    if (insertErr) {
      console.error('Failed to insert agreement:', insertErr);
      return NextResponse.json({ error: 'Failed to save agreement draft' }, { status: 500 });
    }

    return NextResponse.json({ agreement: insertedAgreement });
  } catch (error) {
    console.error('Agreement draft route unexpected error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
