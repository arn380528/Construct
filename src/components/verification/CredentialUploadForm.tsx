'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { uploadCredential } from '@/lib/credentials/credential-actions';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export function CredentialUploadForm({ hasIdProof }: { hasIdProof: boolean }) {
  const [file, setFile] = useState<File | null>(null);
  const [type, setType] = useState<string>('id_proof');
  const [isUploading, setIsUploading] = useState(false);
  const supabase = createClient();

  const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
  const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf'];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      const ext = f.name.split('.').pop()?.toLowerCase();
      if (!ALLOWED_MIME_TYPES.includes(f.type) && (!ext || !ALLOWED_EXTENSIONS.includes(ext))) {
        toast.error('Only JPEG, PNG, and PDF files are allowed');
        e.target.value = '';
        return;
      }
      if (f.size > 10 * 1024 * 1024) {
        toast.error('File size must be under 10MB');
        e.target.value = '';
        return;
      }
      setFile(f);
    }
  };

  const handleUpload = async () => {
    if (!file || !type) return;

    setIsUploading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) throw new Error('Not authenticated');

      const ext = file.name.split('.').pop();
      const filename = `${crypto.randomUUID()}.${ext}`;
      const filePath = `${userId}/${filename}`;

      const { error: storageError } = await supabase.storage
        .from('credentials')
        .upload(filePath, file, { cacheControl: '3600', upsert: false });

      if (storageError) throw storageError;

      const result = await uploadCredential(type as 'id_proof' | 'license' | 'insurance', filePath);
      
      if (result.ok) {
        toast.success('Document uploaded successfully!');
        setFile(null);
        setType('id_proof');
        (document.getElementById('file-upload') as HTMLInputElement).value = '';
      } else {
        throw new Error(result.error);
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || 'Failed to upload document');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        <div className="space-y-2">
          <Label>Document Type</Label>
          <Select value={type} onValueChange={(val) => { if (val) setType(val); }}>
            <SelectTrigger>
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="id_proof">ID Proof</SelectItem>
              <SelectItem value="license" disabled={!hasIdProof}>Professional License</SelectItem>
              <SelectItem value="insurance" disabled={!hasIdProof}>Insurance Certificate</SelectItem>
            </SelectContent>
          </Select>
          {!hasIdProof && (
            <p className="text-xs text-muted-foreground mt-1">
              You must upload an ID Proof before you can upload other credentials.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label>File (Image or PDF, max 10MB)</Label>
          <input
            id="file-upload"
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            onChange={handleFileChange}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        <Button 
          className="w-full" 
          onClick={handleUpload} 
          disabled={!file || !type || isUploading}
        >
          {isUploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Upload Document
        </Button>
      </CardContent>
    </Card>
  );
}
