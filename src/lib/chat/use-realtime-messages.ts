'use client';

import { useEffect, useState, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';

export interface ChatMessage {
  id: string;
  bid_id: string;
  sender_id: string;
  body: string;
  attachment_path: string | null;
  created_at: string;
}

export function useRealtimeMessages(bidId: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();
  const isSubscribed = useRef(false);

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel>;

    const loadMessagesAndSubscribe = async () => {
      setIsLoading(true);
      setError(null);

      // Fetch existing messages
      const { data, error: fetchErr } = await supabase
        .from('messages')
        .select('*')
        .eq('bid_id', bidId)
        .order('created_at', { ascending: true });

      if (fetchErr) {
        setError(fetchErr.message);
        setIsLoading(false);
        return;
      }

      setMessages(data || []);
      setIsLoading(false);

      if (isSubscribed.current) return;

      // Subscribe to realtime inserts
      channel = supabase
        .channel(`messages:${bidId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `bid_id=eq.${bidId}`,
          },
          (payload) => {
            const newMsg = payload.new as ChatMessage;
            setMessages((prev) => {
              // avoid duplicate if optimistic UI was implemented
              if (prev.some((m) => m.id === newMsg.id)) return prev;
              return [...prev, newMsg];
            });
          }
        )
        .subscribe();
      
      isSubscribed.current = true;
    };

    loadMessagesAndSubscribe();

    return () => {
      if (channel) supabase.removeChannel(channel);
      isSubscribed.current = false;
    };
  }, [bidId, supabase]);

  return { messages, isLoading, error };
}
