'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { FileIcon, Loader2, Download } from 'lucide-react';
import Image from 'next/image';

interface AttachmentPreviewProps {
  path: string;
}

export function AttachmentPreview({ path }: AttachmentPreviewProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    let active = true;
    const fetchUrl = async () => {
      const { data, error } = await supabase.storage
        .from('chat-attachments')
        .createSignedUrl(path, 60 * 60); // 1 hour

      if (active) {
        if (data?.signedUrl) {
          setUrl(data.signedUrl);
        } else {
          console.error('Failed to get signed URL for attachment:', error);
        }
        setLoading(false);
      }
    };
    fetchUrl();
    return () => { active = false; };
  }, [path, supabase]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 p-3 bg-muted rounded-md text-sm animate-pulse">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        <span className="text-muted-foreground">Loading attachment...</span>
      </div>
    );
  }

  if (!url) {
    return (
      <div className="flex items-center gap-2 p-3 bg-destructive/10 rounded-md text-sm text-destructive">
        <FileIcon className="h-4 w-4" />
        <span>Failed to load attachment</span>
      </div>
    );
  }

  // Guess type from path
  const isImage = /\.(jpg|jpeg|png|webp)$/i.test(path);

  if (isImage) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="block mt-2 relative group">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt="Attachment"
          className="max-w-[240px] max-h-[240px] object-cover rounded-md border"
        />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-md flex items-center justify-center">
          <Download className="text-white h-6 w-6" />
        </div>
      </a>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 p-3 bg-background border rounded-md text-sm hover:bg-muted/50 transition-colors mt-2"
    >
      <FileIcon className="h-4 w-4 text-muted-foreground" />
      <span className="truncate max-w-[200px]">{path.split('/').pop()}</span>
      <Download className="h-3 w-3 text-muted-foreground ml-auto" />
    </a>
  );
}
