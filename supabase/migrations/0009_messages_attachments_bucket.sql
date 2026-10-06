-- Migration 0009: Chat Attachments Bucket and Policies

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'chat-attachments', 
  'chat-attachments', 
  false, 
  10485760, -- 10 MB limit
  array['image/jpeg','image/png','image/webp','application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Path convention: <bid_id>/<uuid>-<safe-filename>
CREATE POLICY chat_attachments_insert ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'chat-attachments'
  AND public.is_bid_participant(((storage.foldername(name))[1])::uuid)
);

CREATE POLICY chat_attachments_select ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'chat-attachments'
  AND (public.is_admin() OR public.is_bid_participant(((storage.foldername(name))[1])::uuid))
);

-- No delete policy: chat history (including attachments) is permanent, matching messages having no delete policy either.
