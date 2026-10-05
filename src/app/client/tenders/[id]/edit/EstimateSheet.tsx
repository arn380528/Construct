'use client';

import { useState, useRef, useEffect } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Loader2, Send, Wand2, RefreshCw } from 'lucide-react';
import { EstimateTable } from './EstimateTable';
import type { ComputedEstimate } from '@/lib/ai/compute-estimate';

interface EstimateSheetProps {
  tenderId: string;
  disabled: boolean;
}

interface ChatTurn {
  role: 'assistant' | 'user';
  content: string;
}

export function EstimateSheet({ tenderId, disabled }: EstimateSheetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [chat, setChat] = useState<ChatTurn[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [estimate, setEstimate] = useState<ComputedEstimate & {
    assumptions: string[];
    durationDaysMin?: number;
    durationDaysMax?: number;
  } | null>(null);

  const endOfChatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => endOfChatRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  }, [chat, isOpen, isLoading, error]);

  const fetchTurn = async (userMessage?: string) => {
    setIsLoading(true);
    setError(null);

    if (userMessage) {
      setChat((prev) => [...prev, { role: 'user', content: userMessage }]);
    }

    try {
      const res = await fetch('/api/estimate-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenderId, userMessage }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to get estimate');
      }

      if (data.status === 'need_more_info') {
        const joinedQuestions = data.questions.join('\n\n');
        setChat((prev) => [...prev, { role: 'assistant', content: joinedQuestions }]);
      } else if (data.status === 'ready') {
        setChat((prev) => [...prev, { role: 'assistant', content: 'Estimate ready.' }]);
        setEstimate(data.estimate);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpen = (open: boolean) => {
    setIsOpen(open);
    if (open && chat.length === 0 && !estimate) {
      // Auto-start chat on first open
      fetchTurn();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;
    const msg = inputValue.trim();
    setInputValue('');
    fetchTurn(msg);
  };

  return (
    <Sheet open={isOpen} onOpenChange={handleOpen}>
      <SheetTrigger disabled={disabled} className={`${buttonVariants({ variant: 'default' })} gap-2`}>
        <Wand2 className="h-4 w-4" /> Get AI estimate
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto flex flex-col gap-0 p-0">
        <div className="p-6 pb-4 border-b">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Wand2 className="h-5 w-5 text-primary" />
              AI Estimate Assistant
            </SheetTitle>
          </SheetHeader>
        </div>

        {estimate ? (
          <div className="flex-1 p-6 overflow-y-auto">
            <div className="mb-4 flex justify-between items-center bg-muted/50 p-3 rounded-lg border text-sm">
              <p>Estimate generated successfully.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEstimate(null)} // Allows chatting more
                className="gap-2 h-8"
              >
                <RefreshCw className="h-3 w-3" /> Ask something else
              </Button>
            </div>
            <EstimateTable
              tenderId={tenderId}
              initialEstimate={estimate}
              onPublished={() => setIsOpen(false)}
            />
          </div>
        ) : (
          <div className="flex flex-col flex-1 h-[calc(100vh-10rem)]">
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {chat.map((turn, i) => (
                <div
                  key={i}
                  className={`flex ${
                    turn.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                      turn.role === 'user'
                        ? 'bg-primary text-primary-foreground rounded-br-none'
                        : 'bg-muted rounded-bl-none'
                    }`}
                  >
                    {turn.content}
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-muted rounded-2xl rounded-bl-none px-4 py-3 text-sm flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Thinking through your job...
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-destructive/10 text-destructive border border-destructive/20 rounded-lg p-4 text-sm flex flex-col gap-3">
                  <p>{error}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="self-start"
                    onClick={() => fetchTurn(chat[chat.length - 1]?.role === 'user' ? chat[chat.length - 1].content : undefined)}
                  >
                    Try again
                  </Button>
                </div>
              )}

              <div ref={endOfChatRef} className="h-1" />
            </div>

            <div className="p-4 border-t bg-background">
              <form onSubmit={handleSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Type your answer..."
                  className="flex-1 rounded-full border bg-muted/50 px-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  disabled={isLoading}
                />
                <Button
                  type="submit"
                  size="icon"
                  className="rounded-full shrink-0"
                  disabled={!inputValue.trim() || isLoading}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
