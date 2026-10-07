import { supabase } from '../supabase/client';

export async function generateAgreementDraft(tenderId: string) {
  const { data: session } = await supabase.auth.getSession();
  const token = session.session?.access_token;
  
  if (!token) throw new Error('Not authenticated');

  const apiUrl = process.env.EXPO_PUBLIC_SITE_URL || 'http://localhost:3000';
  
  const response = await fetch(`${apiUrl}/api/agreement-draft`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      tenderId
    })
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to generate agreement draft');
  }
  
  return response.json();
}
