'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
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
  const supabase = createClient();

  const handleSend = async () => {
    const trimmed = body.trim();
    if (!trimmed && !file) return;

    setIsSending(true);
    let attachmentPath: string | undefined;

    try {
      if (file) {
        // Upload to chat-attachments
        // Path: <bid_id>/<uuid>-<filename>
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
      } else {
        throw new Error(res.error || 'Failed to send message');
      }
    } catch (err: any) {
      toast.error(err.message || 'An error occurred');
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
    <div className="bg-card border-t p-4">
      {file && (
        <div className="flex items-center gap-2 mb-3 bg-muted w-fit p-2 rounded-md pr-3 text-sm">
          <Paperclip className="h-4 w-4 text-muted-foreground" />
          <span className="truncate max-w-[200px]">{file.name}</span>
          <button
            onClick={() => setFile(null)}
            className="text-muted-foreground hover:text-destructive ml-2"
            disabled={isSending}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 rounded-full text-muted-foreground hover:text-foreground"
          onClick={() => fileInputRef.current?.click()}
          disabled={isSending}
        >
          <Paperclip className="h-5 w-5" />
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

        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          className="min-h-[44px] max-h-[120px] resize-none py-3"
          disabled={isSending}
        />

        <Button
          onClick={handleSend}
          disabled={isSending || (!body.trim() && !file)}
          className="shrink-0 rounded-full h-11 w-11 p-0"
        >
          {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5 ml-[-2px]" />}
        </Button>
      </div>
    </div>
  );
}
