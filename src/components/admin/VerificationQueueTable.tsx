'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/status-badge';
import { CredentialReviewDialog } from './CredentialReviewDialog';
import { createClient } from '@/lib/supabase/client';
import { Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface CredentialRow {
  id: string;
  type: string;
  status: string;
  file_path: string;
  created_at: string;
  reviewed_at?: string | null;
  rejection_reason?: string | null;
  profiles?: {
    full_name: string;
    city: string | null;
  } | null;
}

export function VerificationQueueTable({ credentials }: { credentials: CredentialRow[] }) {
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
    } catch (e: unknown) {
      const errorMsg = e instanceof Error ? e.message : 'Error opening document';
      toast.error(errorMsg);
    }
  };

  const pending = credentials.filter((c) => c.status === 'pending');
  const history = credentials.filter((c) => c.status !== 'pending');

  const formatType = (t: string) => {
    switch (t) {
      case 'id_proof':
        return 'ID Proof';
      case 'license':
        return 'License';
      case 'insurance':
        return 'Insurance';
      default:
        return t.replace(/_/g, ' ');
    }
  };

  return (
    <Card className="border border-border">
      <CardContent className="p-4 sm:p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4 bg-muted/60">
            <TabsTrigger value="pending" className="text-xs px-3 py-1">
              Pending Queue ({pending.length})
            </TabsTrigger>
            <TabsTrigger value="history" className="text-xs px-3 py-1">
              Review History ({history.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="mt-0">
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table className="w-full">
                <TableHeader>
                  <TableRow>
                    <TableHead>Contractor</TableHead>
                    <TableHead>Document Type</TableHead>
                    <TableHead>Submitted Date</TableHead>
                    <TableHead>Document</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pending.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-8 text-center text-xs text-muted-foreground">
                        Verification queue is empty. All documents have been reviewed.
                      </TableCell>
                    </TableRow>
                  ) : (
                    pending.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell>
                          <div className="font-medium text-xs text-foreground">
                            {c.profiles?.full_name || 'Contractor'}
                          </div>
                          <div className="text-[11px] text-muted-foreground">{c.profiles?.city || '—'}</div>
                        </TableCell>
                        <TableCell className="text-xs font-medium">{formatType(c.type)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                          {new Date(c.created_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs gap-1.5"
                            onClick={() => handleViewFile(c.file_path)}
                          >
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" /> View Document
                          </Button>
                        </TableCell>
                        <TableCell className="text-right">
                          <CredentialReviewDialog credentialId={c.id} />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="history" className="mt-0">
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table className="w-full">
                <TableHeader>
                  <TableRow>
                    <TableHead>Contractor</TableHead>
                    <TableHead>Document Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Reviewed On</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-8 text-center text-xs text-muted-foreground">
                        No historical credential reviews found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    history.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium text-xs text-foreground">
                          {c.profiles?.full_name || 'Contractor'}
                        </TableCell>
                        <TableCell className="text-xs">{formatType(c.type)}</TableCell>
                        <TableCell>
                          <StatusBadge status={c.status} className="text-[10px] h-4" />
                        </TableCell>
                        <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                          {c.reviewed_at
                            ? new Date(c.reviewed_at).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })
                            : '—'}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
