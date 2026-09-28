/**
 * Helpers for tender photo storage paths and signed URLs.
 */

/**
 * Builds the storage path for a tender photo.
 * Convention: <tender_id>/<uuid>-<sanitised-filename>
 */
export function buildPhotoPath(tenderId: string, fileName: string): string {
  const uuid = crypto.randomUUID();
  const safe = sanitiseFilename(fileName);
  return `${tenderId}/${uuid}-${safe}`;
}

/**
 * Sanitise a filename: lowercase, only [a-z0-9._-].
 */
export function sanitiseFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    || 'photo';
}

export const TENDER_PHOTOS_BUCKET = 'tender-photos';
export const MAX_PHOTOS = 6;
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB after compression
export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
