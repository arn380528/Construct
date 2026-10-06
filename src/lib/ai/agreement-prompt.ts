import type { ChatMessage } from '@/lib/chat/use-realtime-messages';

export function buildAgreementPrompt(
  tender: any,
  bid: any,
  chatMessages: ChatMessage[],
  clientName: string,
  contractorName: string
) {
  const chatContext = chatMessages.length > 0 
    ? chatMessages.map(m => `${m.sender_id === tender.client_id ? 'Client' : 'Contractor'}: ${m.body}`).join('\n')
    : 'No chat messages exchanged.';

  return `
You are drafting a professional work and finance agreement for a construction/home-services project.
You must return the result as a strict JSON object matching the provided schema.

PROJECT DETAILS:
- Title: ${tender.title || 'Untitled Project'}
- Category: ${tender.categories?.name}
- Location: ${tender.city || 'Not specified'}
- Start Date: ${tender.desired_start || 'Not specified'}
- Description: ${tender.description || 'None'}
- Client: ${clientName}
- Contractor: ${contractorName}

BID DETAILS:
- Total Price: ₹${bid.price}
- Timeline: ${bid.timeline_days} days
- Contractor Note: ${bid.note || 'None'}

CHAT CONTEXT (Last ~50 messages):
${chatContext}

INSTRUCTIONS:
1. "work_terms": Write the work agreement in plain, unambiguous language. It must cover:
   - Scope of work (derived from project details).
   - Materials responsibility.
   - Timeline (${bid.timeline_days} days).
   - Quality and workmanship expectations.
   - Warranty period (use a sensible default e.g. "12 months on workmanship" if not specified).
   - Termination and dispute resolution clause.
   Do not invent facts not supported by the context. Where ambiguous, state a reasonable default and flag it as such (e.g. "[Default: ...]").

2. "finance_terms": Write the financial agreement. It must cover:
   - Total amount: ₹${bid.price}.
   - Milestone schedule: Include the exact milestones and their calculated ₹ amounts based on the bid price.
     ${bid.proposed_milestones.map((m: any) => `- ${m.title}: ${m.percentage}% (₹${Math.round(bid.price * (m.percentage / 100))})`).join('\n')}
   - Payment expectations and timing.
   - Note that funds are held in the Construct platform escrow and released upon milestone approval.

3. "total_amount": Number representing the exact bid price (${bid.price}).

Return ONLY the JSON. No markdown fences.
`;
}
