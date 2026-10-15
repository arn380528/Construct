import { format } from 'date-fns';
import { AttachmentPreview } from './AttachmentPreview';
import { cn } from '@/lib/utils';

interface MessageBubbleProps {
  id: string;
  body: string;
  attachmentPath: string | null;
  createdAt: string;
  isOwnMessage: boolean;
  senderName: string;
  showSender?: boolean;
}

export function MessageBubble({
  body,
  attachmentPath,
  createdAt,
  isOwnMessage,
  senderName,
  showSender = true,
}: MessageBubbleProps) {
  const time = format(new Date(createdAt), 'h:mm a');

  return (
    <div
      className={cn(
        'group flex flex-col mb-1.5 transition-opacity',
        isOwnMessage ? 'items-end' : 'items-start'
      )}
    >
      {showSender && (
        <div className="flex items-center gap-2 mb-1 px-1">
          <span className="text-xs font-medium text-muted-foreground">
            {isOwnMessage ? 'You' : senderName}
          </span>
          <span className="text-[10px] text-muted-foreground tabular-nums">
            {time}
          </span>
        </div>
      )}

      <div
        className={cn(
          'relative max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-xs leading-relaxed',
          isOwnMessage
            ? 'bg-primary text-primary-foreground rounded-tr-sm'
            : 'bg-card text-card-foreground border border-border rounded-tl-sm'
        )}
      >
        {body && (
          <div className="whitespace-pre-wrap break-words">{body}</div>
        )}

        {attachmentPath && (
          <div className={body ? 'mt-2.5 pt-2 border-t border-border/40' : ''}>
            <AttachmentPreview path={attachmentPath} />
          </div>
        )}

        {!showSender && (
          <span
            className={cn(
              'absolute bottom-1 right-2 text-[9px] tabular-nums opacity-0 group-hover:opacity-100 transition-opacity',
              isOwnMessage ? 'text-primary-foreground/70' : 'text-muted-foreground'
            )}
          >
            {time}
          </span>
        )}
      </div>
    </div>
  );
}
