'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

type ActionResult = { ok: true } | { ok: false; error: string };

export async function awardBid(bidId: string, tenderId: string): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    
    // We rely entirely on the SECURITY DEFINER function `award_bid` to handle the logic atomically
    const { error } = await supabase.rpc('award_bid', { p_bid_id: bidId });
    
    if (error) {
      console.error('award_bid RPC error:', error);
      // Surface Postgres RAISE EXCEPTION messages if possible, otherwise generic
      const msg = error.message || 'Failed to award bid';
      return { ok: false, error: msg };
    }

    // Revalidate paths so UI updates instantly
    revalidatePath(`/client/tenders/${tenderId}`);
    revalidatePath('/client/tenders');
    revalidatePath('/contractor/bids');
    revalidatePath('/contractor/tenders');

    return { ok: true };
  } catch (error: any) {
    console.error('awardBid server action error:', error);
    return { ok: false, error: 'An unexpected error occurred' };
  }
}
