import { format } from 'date-fns';
import { AttachmentPreview } from './AttachmentPreview';

interface MessageBubbleProps {
  id: string;
  body: string;
  attachmentPath: string | null;
  createdAt: string;
  isOwnMessage: boolean;
  senderName: string;
}

export function MessageBubble({ body, attachmentPath, createdAt, isOwnMessage, senderName }: MessageBubbleProps) {
  const time = format(new Date(createdAt), 'h:mm a');

  return (
    <div className={`flex flex-col mb-4 ${isOwnMessage ? 'items-end' : 'items-start'}`}>
      <div className="flex items-baseline gap-2 mb-1 mx-1">
        <span className="text-xs font-medium text-muted-foreground">
          {isOwnMessage ? 'You' : senderName}
        </span>
        <span className="text-[10px] text-muted-foreground/70">{time}</span>
      </div>
      
      <div 
        className={`max-w-[80%] rounded-2xl px-4 py-2 ${
          isOwnMessage 
            ? 'bg-primary text-primary-foreground rounded-tr-sm' 
            : 'bg-muted text-foreground rounded-tl-sm border'
        }`}
      >
        {body && <div className="whitespace-pre-wrap text-sm break-words">{body}</div>}
        
        {attachmentPath && (
          <div className={body ? 'mt-2' : ''}>
            <AttachmentPreview path={attachmentPath} />
          </div>
        )}
      </div>
    </div>
  );
}
