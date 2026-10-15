'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Paperclip, Send, X, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { sendMessage } from '@/lib/chat/chat-actions';
import { toast } from 'sonner';

interface MessageComposerProps {
  bidId: string;
}

export function MessageComposer({ bidId }: MessageComposerProps) {
  const [body, setBody] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isSending, setIsSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const supabase = createClient();

  // Auto-resize textarea up to 140px
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const newHeight = Math.min(textareaRef.current.scrollHeight, 140);
      textareaRef.current.style.height = `${newHeight}px`;
    }
  }, [body]);

  const handleSend = async () => {
    const trimmed = body.trim();
    if (!trimmed && !file) return;

    setIsSending(true);
    let attachmentPath: string | undefined;

    try {
      if (file) {
        const uuid = crypto.randomUUID();
        const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
        const path = `${bidId}/${uuid}-${safeName}`;

        const { error: uploadErr } = await supabase.storage
          .from('chat-attachments')
          .upload(path, file);

        if (uploadErr) {
          throw new Error('Failed to upload file');
        }
        attachmentPath = path;
      }

      const res = await sendMessage(bidId, trimmed, attachmentPath);
      if (res.ok) {
        setBody('');
        setFile(null);
        if (textareaRef.current) {
          textareaRef.current.style.height = 'auto';
        }
      } else {
        throw new Error(res.error || 'Failed to send message');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred';
      toast.error(message);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="shrink-0 border-t border-border bg-card p-3 md:p-4">
      <div className="max-w-3xl mx-auto w-full">
        {file && (
          <div className="flex items-center gap-2 mb-3 bg-muted w-fit p-1.5 px-3 rounded-lg border border-border text-xs">
            <Paperclip className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <span className="truncate max-w-[200px] font-medium">{file.name}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setFile(null)}
              className="text-muted-foreground hover:text-destructive h-5 w-5 ml-1"
              disabled={isSending}
              aria-label="Remove attachment"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        <div className="flex items-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 h-10 w-10 text-muted-foreground hover:text-foreground rounded-lg"
            onClick={() => fileInputRef.current?.click()}
            disabled={isSending}
            aria-label="Attach file"
          >
            <Paperclip className="h-4 w-4" />
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  const f = e.target.files[0];
                  if (f.size > 10 * 1024 * 1024) {
                    toast.error('File must be less than 10MB');
                    return;
                  }
                  setFile(f);
                }
              }}
            />
          </Button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
            className="flex-1 min-h-[40px] max-h-[140px] resize-none rounded-lg border border-input bg-background dark:bg-card px-3 py-2 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isSending}
          />

          <Button
            onClick={handleSend}
            disabled={isSending || (!body.trim() && !file)}
            className="shrink-0 h-10 w-10 p-0 rounded-lg"
            aria-label="Send message"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
