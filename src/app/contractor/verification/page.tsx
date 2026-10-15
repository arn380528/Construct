import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { CredentialStatusList } from '@/components/verification/CredentialStatusList';
import { CredentialUploadForm } from '@/components/verification/CredentialUploadForm';
import { PageHeader } from '@/components/ui/page-header';
import { StatusBadge } from '@/components/ui/status-badge';
import { Info } from 'lucide-react';

export const metadata = { title: 'Verification - Construct' };

export default async function VerificationPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData?.user) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_verified')
    .eq('id', userData.user.id)
    .single();

  const { data: credentials } = await supabase
    .from('credentials')
    .select('*')
    .eq('contractor_id', userData.user.id)
    .order('created_at', { ascending: false });

  const hasIdProof = credentials?.some((c) => c.type === 'id_proof');
  const isVerified = Boolean(profile?.is_verified);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Contractor Verification"
        description="Verify your identity, contractor licence, and liability insurance to receive the Verified badge and increase bid acceptance."
        actions={
          <StatusBadge
            status={isVerified ? 'verified' : 'unverified'}
            label={isVerified ? 'Verified Contractor' : 'Unverified'}
            className="text-xs px-2.5 py-1"
          />
        }
      />

      <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-4 text-xs text-muted-foreground">
        <Info className="h-4 w-4 text-accent shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Upload your government-issued ID proof first (Aadhaar or Voter ID). Once ID proof is submitted, upload your contractor licence or insurance document. Our administration team reviews documents within 24–48 hours.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 pt-2">
        <div className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Upload Document
          </h2>
          <CredentialUploadForm hasIdProof={hasIdProof || false} />
        </div>

        <div className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Document Status
          </h2>
          <CredentialStatusList credentials={credentials || []} />
        </div>
      </div>
    </div>
  );
}
