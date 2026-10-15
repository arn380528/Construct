'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import { MessageBubble } from './MessageBubble';
import { useRealtimeMessages } from '@/lib/chat/use-realtime-messages';
import { Loader2, MessageSquare, ArrowDown } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { isToday, isYesterday, format } from 'date-fns';

interface ChatThreadProps {
  bidId: string;
  currentUserId: string;
  otherPartyName: string;
}

function formatDateSeparator(dateString: string): string {
  const d = new Date(dateString);
  if (isToday(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'd MMMM yyyy');
}

export function ChatThread({ bidId, currentUserId, otherPartyName }: ChatThreadProps) {
  const { messages, isLoading, error } = useRealtimeMessages(bidId);
  const containerRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const [isNearBottom, setIsNearBottom] = useState(true);
  const [hasNewMessages, setHasNewMessages] = useState(false);
  const prevMessagesLength = useRef(messages.length);

  // Group messages by date and sender
  const groupedData = useMemo(() => {
    const items: Array<
      | { type: 'date'; text: string; id: string }
      | {
          type: 'message';
          msg: (typeof messages)[0];
          showSender: boolean;
        }
    > = [];

    let lastDate = '';
    let lastSenderId = '';
    let lastMessageTime = 0;

    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      const msgDate = new Date(msg.created_at);
      const dateKey = format(msgDate, 'yyyy-MM-dd');

      if (dateKey !== lastDate) {
        items.push({
          type: 'date',
          text: formatDateSeparator(msg.created_at),
          id: `date-${dateKey}`,
        });
        lastDate = dateKey;
        lastSenderId = '';
      }

      const timeDiffMinutes = (msgDate.getTime() - lastMessageTime) / (1000 * 60);
      const isSameSender = msg.sender_id === lastSenderId && timeDiffMinutes < 5;

      items.push({
        type: 'message',
        msg,
        showSender: !isSameSender,
      });

      lastSenderId = msg.sender_id;
      lastMessageTime = msgDate.getTime();
    }

    return items;
  }, [messages]);

  // Handle scroll events
  const handleScroll = () => {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    const distanceFromBottom = scrollHeight - (scrollTop + clientHeight);
    const near = distanceFromBottom < 120;
    setIsNearBottom(near);
    if (near) {
      setHasNewMessages(false);
    }
  };

  const handleScrollToBottom = () => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
    setHasNewMessages(false);
  };

  useEffect(() => {
    if (messages.length > prevMessagesLength.current) {
      if (isNearBottom) {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
      } else {
        const timer = setTimeout(() => setHasNewMessages(true), 0);
        return () => clearTimeout(timer);
      }
    }
    prevMessagesLength.current = messages.length;
  }, [messages.length, isNearBottom]);

  // Initial scroll
  useEffect(() => {
    if (!isLoading && messages.length > 0) {
      endRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [isLoading, messages.length]);

  if (isLoading && messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center bg-muted/20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center bg-muted/20 p-6">
        <p className="text-destructive text-sm font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-muted/15">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-6"
      >
        <div className="max-w-3xl mx-auto w-full min-h-full flex flex-col justify-end">
          {messages.length === 0 ? (
            <div className="my-auto py-12">
              <EmptyState
                icon={MessageSquare}
                title="Start the conversation"
                description={`Send a message to ${otherPartyName} regarding project details, milestones, or timeline.`}
                className="bg-card/70 border-border"
              />
            </div>
          ) : (
            groupedData.map((item) => {
              if (item.type === 'date') {
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-center my-4"
                  >
                    <span className="text-[11px] font-medium tracking-wide uppercase px-2.5 py-1 rounded-full bg-muted text-muted-foreground border border-border/60">
                      {item.text}
                    </span>
                  </div>
                );
              }

              const isOwn = item.msg.sender_id === currentUserId;
              return (
                <MessageBubble
                  key={item.msg.id}
                  id={item.msg.id}
                  body={item.msg.body}
                  attachmentPath={item.msg.attachment_path}
                  createdAt={item.msg.created_at}
                  isOwnMessage={isOwn}
                  senderName={isOwn ? 'You' : otherPartyName}
                  showSender={item.showSender}
                />
              );
            })
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* Floating "New Messages" Pill */}
      {hasNewMessages && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
          <Button
            size="sm"
            onClick={handleScrollToBottom}
            className="rounded-full shadow-md bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5 text-xs h-8 px-3"
          >
            <ArrowDown className="h-3.5 w-3.5" />
            New messages
          </Button>
        </div>
      )}
    </div>
  );
}
