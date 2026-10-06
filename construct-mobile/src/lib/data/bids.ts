import { supabase } from '../supabase/client';

export async function submitBid(tenderId: string, amount: number, milestones: any[]) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: bid, error: insertError } = await supabase
    .from('bids')
    .insert({
      tender_id: tenderId,
      contractor_id: user.id,
      amount,
      milestones,
      status: 'submitted'
    })
    .select('id')
    .single();

  if (insertError) throw new Error(insertError.message);
  return bid;
}

export async function awardBid(tenderId: string, bidId: string) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  
  const { error: tenderError } = await supabase
    .from('tenders')
    .update({ 
      status: 'awarded',
      awarded_bid_id: bidId
    })
    .eq('id', tenderId)
    .eq('client_id', user.id);
    
  if (tenderError) throw new Error(tenderError.message);
  
  const { error: bidError } = await supabase
    .from('bids')
    .update({ status: 'awarded' })
    .eq('id', bidId);
    
  if (bidError) throw new Error(bidError.message);
  
  return true;
}
