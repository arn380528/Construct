import { supabase } from '../supabase/client';
import { getApiBaseUrl } from './config';

export async function sendEstimateMessage(tenderId: string, messages: any[] = [], userMessage?: string) {
  const { data: session } = await supabase.auth.getSession();
  const token = session.session?.access_token;
  
  if (!token) throw new Error('Not authenticated');

  const apiUrl = getApiBaseUrl();

  const extractedUserMessage = userMessage ?? (
    Array.isArray(messages) && messages.length > 0
      ? (typeof messages[messages.length - 1] === 'string'
          ? messages[messages.length - 1]
          : messages[messages.length - 1]?.content)
      : undefined
  );
  
  const response = await fetch(`${apiUrl}/api/estimate-chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      messages,
      userMessage: extractedUserMessage,
      tenderId
    })
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.error || 'Failed to fetch estimate');
  }
  
  return response.json();
}
