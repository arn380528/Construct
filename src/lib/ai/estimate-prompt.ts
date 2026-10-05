/**
 * Builds the system/instruction prompt for the Gemini estimate chat.
 */
import type { FormSchema, FormField } from '@/lib/forms/schema-types';

interface RateRow {
  id: string;
  item_name: string;
  unit: string;
  rate_min: number;
  rate_max: number;
  notes: string | null;
}

interface ChatTurn {
  role: 'assistant' | 'user';
  content: string;
}

/**
 * Format a single form field answer with its label and unit for the prompt.
 */
function formatFieldAnswer(field: FormField, value: unknown): string {
  if (value === undefined || value === null || value === '') return '';

  const unit = field.unit ? ` (${field.unit})` : '';

  // For select/radio, resolve option labels
  if ((field.type === 'select' || field.type === 'radio') && field.options) {
    const option = field.options.find((o) => o.value === value);
    return `- ${field.label}${unit}: ${option?.label || value}`;
  }

  // For multiselect, resolve all option labels
  if (field.type === 'multiselect' && field.options && Array.isArray(value)) {
    const labels = value.map((v) => {
      const opt = field.options!.find((o) => o.value === v);
      return opt?.label || v;
    });
    return `- ${field.label}: ${labels.join(', ')}`;
  }

  // For boolean
  if (field.type === 'boolean') {
    return `- ${field.label}: ${value ? 'Yes' : 'No'}`;
  }

  return `- ${field.label}${unit}: ${value}`;
}

export function buildSystemPrompt(
  categoryName: string,
  formSchema: FormSchema,
  details: Record<string, unknown>,
  rateRows: RateRow[],
  chatTranscript: ChatTurn[] = [],
): string {
  // Format client answers
  const answers = formSchema.fields
    .map((field) => formatFieldAnswer(field, details[field.key]))
    .filter((s) => s.length > 0)
    .join('\n');

  // Format rate table
  const rateTable = rateRows
    .map(
      (r, i) =>
        `${i + 1}. ID: ${r.id} | ${r.item_name} | Unit: ${r.unit} | ₹${r.rate_min}–₹${r.rate_max}${r.notes ? ` | Note: ${r.notes}` : ''}`
    )
    .join('\n');

  // Format prior chat turns
  const priorChat =
    chatTranscript.length > 0
      ? '\n\nPRIOR CONVERSATION:\n' +
        chatTranscript
          .map((t) => `${t.role === 'assistant' ? 'ASSISTANT' : 'CLIENT'}: ${t.content}`)
          .join('\n')
      : '';

  return `You are a construction cost estimator for Nagpur, India. You are helping a client get an indicative cost estimate for a "${categoryName}" job.

RULES:
1. Only use rate_table IDs from the list provided below. Never invent IDs.
2. Derive quantities from the client's answers (e.g. built-up area → cement bags, wall length × height → wall area for masonry).
3. If critical information needed to estimate quantities is missing or contradictory, set status to "need_more_info" and ask at most 3 short, specific clarifying questions. Do NOT ask about things that have already been answered.
4. Otherwise set status to "ready" and produce complete line items.
5. Milestone percentages MUST sum to exactly 100.
6. Keep rationale and assumptions concise (under 200 and 300 chars respectively).
7. You do NOT do any arithmetic on costs — just provide quantities. The server will compute totals from rate_table × quantity.
8. Be practical and realistic for Nagpur construction market conditions.

CLIENT'S ANSWERS:
${answers || '(No details provided yet)'}

ALLOWED RATE TABLE (use only these IDs):
${rateTable}${priorChat}`;
}

export function buildUserMessage(userMessage?: string): string {
  if (!userMessage) {
    return 'Please analyze the client\'s answers above and either ask clarifying questions if critical information is missing, or produce a complete estimate with line items, assumptions, and milestones.';
  }
  return userMessage;
}
