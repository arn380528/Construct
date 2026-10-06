import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { CredentialStatusList } from '@/components/verification/CredentialStatusList';
import { CredentialUploadForm } from '@/components/verification/CredentialUploadForm';
import { Badge } from '@/components/ui/badge';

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

  const hasIdProof = credentials?.some(c => c.type === 'id_proof');

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Verification Center</h1>
        <Badge variant={profile?.is_verified ? 'default' : 'secondary'} className="text-sm">
          {profile?.is_verified ? 'Verified Contractor' : 'Unverified'}
        </Badge>
      </div>
      
      <p className="text-muted-foreground">
        Upload your identity proof and professional credentials. 
        You must upload an ID proof before uploading your license or insurance. 
        At least one approved license or insurance document is required to become verified.
      </p>

      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <h2 className="text-xl font-semibold mb-4">Upload New Document</h2>
          <CredentialUploadForm hasIdProof={hasIdProof || false} />
        </div>
        
        <div>
          <h2 className="text-xl font-semibold mb-4">Your Credentials</h2>
          <CredentialStatusList credentials={credentials || []} />
        </div>
      </div>
    </div>
  );
}
