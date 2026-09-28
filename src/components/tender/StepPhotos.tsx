'use client';

import { PhotoUploader } from './PhotoUploader';

interface StepPhotosProps {
  tenderId: string;
  existingPhotos: string[];
  signedUrls: Record<string, string>;
  onPhotosChange: (paths: string[]) => void;
}

export function StepPhotos({ tenderId, existingPhotos, signedUrls, onPhotosChange }: StepPhotosProps) {
  return (
    <div className="space-y-4">
      <PhotoUploader
        tenderId={tenderId}
        existingPhotos={existingPhotos}
        signedUrls={signedUrls}
        onPhotosChange={onPhotosChange}
      />
    </div>
  );
}
