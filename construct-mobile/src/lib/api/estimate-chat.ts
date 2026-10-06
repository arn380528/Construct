import { supabase } from '../supabase/client';

export async function sendEstimateMessage(tenderId: string, messages: any[]) {
  const { data: session } = await supabase.auth.getSession();
  const token = session.session?.access_token;
  
  if (!token) throw new Error('Not authenticated');

  const apiUrl = process.env.EXPO_PUBLIC_SITE_URL || 'http://localhost:3000';
  
  const response = await fetch(`${apiUrl}/api/estimate-chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      messages,
      tenderId
    })
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch estimate');
  }
  
  return response.json();
}
