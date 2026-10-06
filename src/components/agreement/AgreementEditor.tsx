'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Loader2, Download, AlertTriangle } from 'lucide-react';
import { saveAgreementEdit } from '@/lib/agreements/agreement-actions';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { AcceptancePanel } from './AcceptancePanel';

interface AgreementEditorProps {
  tenderId: string;
  isClient: boolean;
  agreement: any | null; // null if no agreement drafted yet
}

export function AgreementEditor({ tenderId, isClient, agreement }: AgreementEditorProps) {
  const [isDrafting, setIsDrafting] = useState(false);
  
  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [workTerms, setWorkTerms] = useState(agreement?.work_terms || '');
  const [financeTerms, setFinanceTerms] = useState(agreement?.finance_terms || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const supabase = createClient();

  const handleDraft = async () => {
    setIsDrafting(true);
    try {
      const res = await fetch('/api/agreement-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenderId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      // reload to get the new agreement
      window.location.reload();
    } catch (err: any) {
      toast.error(err.message || 'Failed to draft agreement');
      setIsDrafting(false);
    }
  };

  const handleSaveEdits = async () => {
    setIsSaving(true);
    const res = await saveAgreementEdit(agreement.id, workTerms, financeTerms);
    if (res.ok) {
      toast.success('Edits saved');
      setIsEditing(false);
    } else {
      toast.error(res.error || 'Failed to save edits');
    }
    setIsSaving(false);
  };

  const handleDownload = async () => {
    if (!agreement.pdf_path) return;
    setIsDownloading(true);
    const { data, error } = await supabase.storage
      .from('agreement-pdfs')
      .createSignedUrl(agreement.pdf_path, 60);
    
    if (data?.signedUrl) {
      window.open(data.signedUrl, '_blank');
    } else {
      toast.error('Failed to download PDF');
    }
    setIsDownloading(false);
  };

  if (!agreement) {
    if (isClient) {
      return (
        <Card className="text-center py-12">
          <CardContent className="space-y-4">
            <div className="mx-auto bg-muted w-12 h-12 rounded-full flex items-center justify-center">
              <Loader2 className={`h-6 w-6 text-muted-foreground ${isDrafting ? 'animate-spin' : 'hidden'}`} />
            </div>
            <div>
              <h3 className="font-semibold text-lg">No Agreement Yet</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
                Generate a draft agreement automatically using the project details, winning bid, and your chat history.
              </p>
            </div>
            <Button onClick={handleDraft} disabled={isDrafting}>
              {isDrafting ? 'Drafting with AI...' : 'Draft agreement with AI'}
            </Button>
          </CardContent>
        </Card>
      );
    } else {
      return (
        <Card className="text-center py-12 border-dashed">
          <CardContent>
            <p className="text-muted-foreground">Waiting for the client to draft the agreement.</p>
          </CardContent>
        </Card>
      );
    }
  }

  const isActive = agreement.status === 'active';
  const hasAcceptances = agreement.client_accepted_at || agreement.contractor_accepted_at;

  return (
    <div className="space-y-6">
      {isActive && agreement.pdf_path && (
        <div className="flex justify-end">
          <Button onClick={handleDownload} disabled={isDownloading} className="gap-2">
            {isDownloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Download PDF
          </Button>
        </div>
      )}

      {/* Editor/Viewer */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle>Work Terms</CardTitle>
            <CardDescription>Scope, timeline, and responsibilities</CardDescription>
          </div>
          {!isActive && !isEditing && (
            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>Edit</Button>
          )}
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <Textarea
              value={workTerms}
              onChange={(e) => setWorkTerms(e.target.value)}
              className="min-h-[200px]"
            />
          ) : (
            <div className="bg-muted/30 p-4 rounded-md whitespace-pre-wrap text-sm border">
              {agreement.work_terms}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle>Finance Terms</CardTitle>
            <CardDescription>Amount: ₹{agreement.total_amount}</CardDescription>
          </div>
          {!isActive && !isEditing && (
            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>Edit</Button>
          )}
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <Textarea
              value={financeTerms}
              onChange={(e) => setFinanceTerms(e.target.value)}
              className="min-h-[200px]"
            />
          ) : (
            <div className="bg-muted/30 p-4 rounded-md whitespace-pre-wrap text-sm border">
              {agreement.finance_terms}
            </div>
          )}
        </CardContent>
      </Card>

      {isEditing && (
        <div className="flex flex-col items-end gap-3 p-4 bg-muted/50 rounded-lg border">
          {hasAcceptances && (
            <div className="flex items-center gap-2 text-amber-600 bg-amber-50 px-3 py-2 rounded-md w-full text-sm">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <p>Warning: Editing the terms will clear existing acceptances and require both parties to re-review and accept again.</p>
            </div>
          )}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => {
              setIsEditing(false);
              setWorkTerms(agreement.work_terms);
              setFinanceTerms(agreement.finance_terms);
            }}>Cancel</Button>
            <Button onClick={handleSaveEdits} disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save edits
            </Button>
          </div>
        </div>
      )}

      {/* Acceptances */}
      {!isEditing && (
        <AcceptancePanel
          agreementId={agreement.id}
          isClient={isClient}
          clientAcceptedAt={agreement.client_accepted_at}
          clientAcceptedName={agreement.client_accepted_name}
          contractorAcceptedAt={agreement.contractor_accepted_at}
          contractorAcceptedName={agreement.contractor_accepted_name}
        />
      )}
    </div>
  );
}
