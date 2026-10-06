'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { CredentialReviewDialog } from './CredentialReviewDialog';
import { createClient } from '@/lib/supabase/client';
import { Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function VerificationQueueTable({ credentials }: { credentials: any[] }) {
  const [activeTab, setActiveTab] = useState('pending');
  const supabase = createClient();

  const handleViewFile = async (filePath: string) => {
    try {
      const { data, error } = await supabase.storage
        .from('credentials')
        .createSignedUrl(filePath, 60);
      
      if (error) throw error;
      if (data?.signedUrl) {
        window.open(data.signedUrl, '_blank');
      }
    } catch (e: any) {
      toast.error(e.message || 'Error opening file');
    }
  };

  const pending = credentials.filter(c => c.status === 'pending');
  const history = credentials.filter(c => c.status !== 'pending');

  const formatType = (t: string) => t === 'id_proof' ? 'ID Proof' : t === 'license' ? 'License' : t === 'insurance' ? 'Insurance' : t;

  return (
    <Card>
      <CardContent className="p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="pending">Pending Queue ({pending.length})</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          
          <TabsContent value="pending" className="mt-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">Contractor</th>
                    <th className="text-left py-3 px-4 font-medium">Type</th>
                    <th className="text-left py-3 px-4 font-medium">Submitted</th>
                    <th className="text-left py-3 px-4 font-medium">File</th>
                    <th className="text-left py-3 px-4 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pending.map(c => (
                    <tr key={c.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="py-3 px-4">
                        <div className="font-medium">{c.profiles?.full_name}</div>
                        <div className="text-xs text-muted-foreground">{c.profiles?.city}</div>
                      </td>
                      <td className="py-3 px-4">{formatType(c.type)}</td>
                      <td className="py-3 px-4">{new Date(c.created_at).toLocaleDateString()}</td>
                      <td className="py-3 px-4">
                        <Button variant="ghost" size="sm" onClick={() => handleViewFile(c.file_path)}>
                          <Eye className="h-4 w-4 mr-2" /> View
                        </Button>
                      </td>
                      <td className="py-3 px-4">
                        <CredentialReviewDialog credentialId={c.id} />
                      </td>
                    </tr>
                  ))}
                  {pending.length === 0 && (
                    <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Queue is empty!</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="history" className="mt-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">Contractor</th>
                    <th className="text-left py-3 px-4 font-medium">Type</th>
                    <th className="text-left py-3 px-4 font-medium">Status</th>
                    <th className="text-left py-3 px-4 font-medium">Reviewed On</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map(c => (
                    <tr key={c.id} className="border-b last:border-0">
                      <td className="py-3 px-4 font-medium">{c.profiles?.full_name}</td>
                      <td className="py-3 px-4">{formatType(c.type)}</td>
                      <td className="py-3 px-4">
                        {c.status === 'approved' 
                          ? <Badge className="bg-green-100 text-green-800">Approved</Badge>
                          : <Badge variant="destructive" title={c.rejection_reason}>Rejected</Badge>
                        }
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {c.reviewed_at ? new Date(c.reviewed_at).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                  {history.length === 0 && (
                    <tr><td colSpan={4} className="py-8 text-center text-muted-foreground">No history.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
