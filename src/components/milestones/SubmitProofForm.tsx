'use client';

import { useState, useRef, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { submitMilestoneProof } from '@/lib/escrow/escrow-actions';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import imageCompression from 'browser-image-compression';
import { ImagePlus, Loader2, X } from 'lucide-react';

interface SubmitProofFormProps {
  milestoneId: string;
  tenderId: string;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function SubmitProofForm({ milestoneId, tenderId }: SubmitProofFormProps) {
  const [photos, setPhotos] = useState<{ path: string; file: File; preview: string }[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (photos.length + files.length > 5) {
      toast.error('Maximum 5 photos allowed per submission.');
      return;
    }

    const newPhotos = [...photos];
    for (const file of Array.from(files)) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(`${file.name}: Only JPEG, PNG, and WebP are allowed`);
        continue;
      }

      try {
        const compressed = await imageCompression(file, {
          maxSizeMB: 1,
          maxWidthOrHeight: 1600,
          useWebWorker: true,
        });

        if (compressed.size > 5 * 1024 * 1024) {
          toast.error(`${file.name} is too large even after compression.`);
          continue;
        }

        const ext = file.name.split('.').pop();
        const uuid = crypto.randomUUID();
        const path = `${tenderId}/${milestoneId}/${uuid}.${ext}`;
        
        newPhotos.push({
          path,
          file: compressed,
          preview: URL.createObjectURL(compressed),
        });
      } catch (err) {
        console.error('Compression error:', err);
        toast.error(`Failed to process ${file.name}`);
      }
    }

    setPhotos(newPhotos);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [photos, tenderId, milestoneId]);

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (photos.length === 0) {
      toast.error('At least one photo is required.');
      return;
    }

    setIsUploading(true);
    const supabase = createClient();
    const uploadedPaths: string[] = [];

    // Upload files
    for (const p of photos) {
      const { error } = await supabase.storage
        .from('milestone-proofs')
        .upload(p.path, p.file, { contentType: p.file.type });

      if (error) {
        console.error('Upload error:', error);
        toast.error(`Failed to upload one or more photos.`);
        setIsUploading(false);
        return; // Halt if an upload fails
      }
      uploadedPaths.push(p.path);
    }

    // Call server action
    const result = await submitMilestoneProof(milestoneId, uploadedPaths);
    setIsUploading(false);

    if (result.ok) {
      toast.success('Proof submitted successfully!');
      setPhotos([]);
    } else {
      toast.error(result.error || 'Failed to submit proof');
    }
  };

  return (
    <div className="space-y-4 border rounded-md p-4 bg-muted/30">
      <h3 className="font-medium text-sm">Submit Proof of Completion</h3>
      
      <div className="flex flex-wrap gap-4">
        {photos.map((p, i) => (
          <div key={p.path} className="relative w-24 h-24 border rounded overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.preview} alt="Preview" className="w-full h-full object-cover" />
            <button
              onClick={() => removePhoto(i)}
              className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-0.5 hover:bg-black"
              disabled={isUploading}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}

        {photos.length < 5 && (
          <label className="flex flex-col items-center justify-center w-24 h-24 border-2 border-dashed rounded cursor-pointer hover:border-primary/50 text-muted-foreground hover:text-primary transition-colors">
            <ImagePlus className="h-6 w-6 mb-1" />
            <span className="text-xs">Add Photo</span>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFileSelect}
              disabled={isUploading}
            />
          </label>
        )}
      </div>

      <div className="flex justify-end pt-2">
        <Button onClick={handleSubmit} disabled={isUploading || photos.length === 0}>
          {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Submit Proof
        </Button>
      </div>
    </div>
  );
}
