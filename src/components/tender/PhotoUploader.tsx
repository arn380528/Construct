'use client';

import { useState, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { updateTenderPhotos } from '@/app/client/tenders/actions';
import {
  TENDER_PHOTOS_BUCKET,
  MAX_PHOTOS,
  ALLOWED_TYPES,
  buildPhotoPath,
} from '@/lib/storage/tender-photos';
import { Button } from '@/components/ui/button';
import { X, Upload, Loader2, ImagePlus } from 'lucide-react';
import { toast } from 'sonner';
import imageCompression from 'browser-image-compression';

interface PhotoUploaderProps {
  tenderId: string;
  existingPhotos: string[];
  signedUrls: Record<string, string>;
  onPhotosChange: (paths: string[]) => void;
}

interface PhotoItem {
  path: string;
  previewUrl: string;
  isUploading?: boolean;
}

export function PhotoUploader({
  tenderId,
  existingPhotos,
  signedUrls,
  onPhotosChange,
}: PhotoUploaderProps) {
  const [photos, setPhotos] = useState<PhotoItem[]>(
    existingPhotos.map((path) => ({
      path,
      previewUrl: signedUrls[path] || '',
    }))
  );
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;

      const remainingSlots = MAX_PHOTOS - photos.length;
      if (remainingSlots <= 0) {
        toast.error(`Maximum ${MAX_PHOTOS} photos allowed`);
        return;
      }

      const filesToUpload = Array.from(files).slice(0, remainingSlots);
      if (filesToUpload.length < files.length) {
        toast.warning(`Only uploading ${filesToUpload.length} of ${files.length} files (limit: ${MAX_PHOTOS})`);
      }

      setIsUploading(true);
      const supabase = createClient();
      const newPhotos: PhotoItem[] = [];

      for (const file of filesToUpload) {
        // Validate type
        if (!ALLOWED_TYPES.includes(file.type as (typeof ALLOWED_TYPES)[number])) {
          toast.error(`${file.name}: only JPEG, PNG, and WebP are allowed`);
          continue;
        }

        try {
          // Compress the image client-side
          const compressed = await imageCompression(file, {
            maxSizeMB: 1,
            maxWidthOrHeight: 1600,
            useWebWorker: true,
          });

          if (compressed.size > 5 * 1024 * 1024) {
            toast.error(`${file.name}: file too large even after compression (max 5 MB)`);
            continue;
          }

          const path = buildPhotoPath(tenderId, file.name);

          const { error: uploadError } = await supabase.storage
            .from(TENDER_PHOTOS_BUCKET)
            .upload(path, compressed, {
              contentType: compressed.type,
              upsert: false,
            });

          if (uploadError) {
            toast.error(`${file.name}: upload failed — ${uploadError.message}`);
            continue;
          }

          // Create a local preview URL
          const previewUrl = URL.createObjectURL(compressed);
          newPhotos.push({ path, previewUrl });
        } catch (err) {
          toast.error(`${file.name}: compression failed`);
          console.error(err);
        }
      }

      if (newPhotos.length > 0) {
        const updatedPhotos = [...photos, ...newPhotos];
        setPhotos(updatedPhotos);
        const paths = updatedPhotos.map((p) => p.path);
        onPhotosChange(paths);
        await updateTenderPhotos(tenderId, paths);
        toast.success(`${newPhotos.length} photo(s) uploaded`);
      }

      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    [photos, tenderId, onPhotosChange]
  );

  const handleRemove = useCallback(
    async (index: number) => {
      const photo = photos[index];
      const supabase = createClient();

      // Remove from storage
      const { error } = await supabase.storage
        .from(TENDER_PHOTOS_BUCKET)
        .remove([photo.path]);

      if (error) {
        toast.error(`Failed to delete photo: ${error.message}`);
        return;
      }

      // Revoke object URL if it's a blob URL
      if (photo.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(photo.previewUrl);
      }

      const updatedPhotos = photos.filter((_, i) => i !== index);
      setPhotos(updatedPhotos);
      const paths = updatedPhotos.map((p) => p.path);
      onPhotosChange(paths);
      await updateTenderPhotos(tenderId, paths);
      toast.success('Photo removed');
    },
    [photos, tenderId, onPhotosChange]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Site Photos</h2>
        <p className="text-sm text-muted-foreground">
          {photos.length}/{MAX_PHOTOS} photos
        </p>
      </div>

      {/* Photo grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {photos.map((photo, i) => (
          <div
            key={photo.path}
            className="relative aspect-square rounded-lg overflow-hidden border bg-muted group"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.previewUrl}
              alt={`Photo ${i + 1}`}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => handleRemove(i)}
              className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}

        {/* Upload button */}
        {photos.length < MAX_PHOTOS && (
          <label
            className={`aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary/50 hover:bg-muted/50 transition-colors ${
              isUploading ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {isUploading ? (
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            ) : (
              <>
                <ImagePlus className="h-8 w-8 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Add photo</span>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              onChange={(e) => handleUpload(e.target.files)}
              disabled={isUploading}
            />
          </label>
        )}
      </div>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Upload className="h-3 w-3" />
        <span>JPEG, PNG, or WebP. Max 5 MB each after compression. Up to {MAX_PHOTOS} photos.</span>
      </div>
    </div>
  );
}
