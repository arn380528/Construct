'use client';

import { useEffect, useRef } from 'react';
import { MessageBubble } from './MessageBubble';
import { useRealtimeMessages } from '@/lib/chat/use-realtime-messages';
import { Loader2 } from 'lucide-react';

interface ChatThreadProps {
  bidId: string;
  currentUserId: string;
  otherPartyName: string;
}

export function ChatThread({ bidId, currentUserId, otherPartyName }: ChatThreadProps) {
  const { messages, isLoading, error } = useRealtimeMessages(bidId);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (isLoading && messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center bg-muted/10">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center bg-muted/10">
        <p className="text-destructive text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 bg-muted/10 flex flex-col min-h-[400px]">
      {messages.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
          No messages yet. Say hello!
        </div>
      ) : (
        messages.map((msg) => {
          const isOwn = msg.sender_id === currentUserId;
          // Determine the display name based on sender_id.
          // This requires knowing if the current user is client or contractor,
          // but we can just map the other party's name. We pass clientName and contractorName.
          // Wait, if the sender is not currentUserId, we just need to show the other person's name.
          // It's safer if we pass a map or if we know which one is the other party.
          // For simplicity, since the parent knows who the current user is, the other must be the other.
          // But wait, the thread receives `clientName` and `contractorName`, how does it know which is sender_id?
          // It doesn't, unless we pass `clientId` and `contractorId`.
          // Let's just use a generic name for now or assume parent provides a map.
          // Let's pass `otherPartyName` directly to `ChatThread` to simplify.
          
          return (
            <MessageBubble
              key={msg.id}
              id={msg.id}
              body={msg.body}
              attachmentPath={msg.attachment_path}
              createdAt={msg.created_at}
              isOwnMessage={isOwn}
              senderName={isOwn ? 'You' : otherPartyName}
            />
          );
        })
      )}
      <div ref={endRef} />
    </div>
  );
}
