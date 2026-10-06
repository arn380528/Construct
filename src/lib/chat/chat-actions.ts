'use server';

import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const sendMessageSchema = z.object({
  bidId: z.string().uuid(),
  body: z.string().max(2000),
  attachmentPath: z.string().optional(),
});

type ActionResult = { ok: true } | { ok: false; error: string };

export async function sendMessage(
  bidId: string,
  body: string,
  attachmentPath?: string
): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { ok: false, error: 'Not authenticated' };

    const parsed = sendMessageSchema.safeParse({ bidId, body, attachmentPath });
    if (!parsed.success) {
      return { ok: false, error: 'Invalid input' };
    }
    const data = parsed.data;

    // Optional: Validate attachmentPath format
    if (data.attachmentPath && !data.attachmentPath.startsWith(`${bidId}/`)) {
      return { ok: false, error: 'Invalid attachment path' };
    }

    // Insert into messages (RLS ensures user is bid participant)
    const { error: insertErr } = await supabase
      .from('messages')
      .insert({
        bid_id: data.bidId,
        sender_id: user.id,
        body: data.body,
        attachment_path: data.attachmentPath || null,
      });

    if (insertErr) {
      console.error('sendMessage insert error:', insertErr);
      return { ok: false, error: 'Failed to send message. You may not have access.' };
    }

    return { ok: true };
  } catch (error) {
    console.error('sendMessage unexpected error:', error);
    return { ok: false, error: 'An unexpected error occurred' };
  }
}
