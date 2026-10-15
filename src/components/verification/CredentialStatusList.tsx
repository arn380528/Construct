import { StatusBadge } from '@/components/ui/status-badge';
import { Card, CardContent } from '@/components/ui/card';
import { FileText, CheckCircle2, XCircle, Clock, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';

interface CredentialItem {
  id: string;
  type: string;
  status: string;
  created_at: string;
  rejection_reason?: string | null;
}

export function CredentialStatusList({ credentials }: { credentials: CredentialItem[] }) {
  if (!credentials || credentials.length === 0) {
    return (
      <Card className="border border-border">
        <CardContent className="pt-6 text-center text-muted-foreground py-8 text-xs">
          No verification documents uploaded yet.
        </CardContent>
      </Card>
    );
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
      case 'rejected':
        return <XCircle className="h-4 w-4 text-destructive" />;
      default:
        return <Clock className="h-4 w-4 text-amber-500" />;
    }
  };

  const formatType = (type: string) => {
    switch (type) {
      case 'id_proof':
        return 'Identity Proof (Aadhaar / Voter ID)';
      case 'license':
        return 'Professional Contractor License';
      case 'insurance':
        return 'Public Liability Insurance';
      default:
        return type.replace(/_/g, ' ');
    }
  };

  return (
    <div className="space-y-3">
      {credentials.map((cred) => (
        <Card key={cred.id} className="border border-border">
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="mt-0.5 shrink-0">{getStatusIcon(cred.status)}</div>
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-semibold text-foreground truncate">
                    {formatType(cred.type)}
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5 tabular-nums">
                    <FileText className="h-3 w-3" />
                    Uploaded {format(new Date(cred.created_at), 'd MMM yyyy')}
                  </div>

                  {cred.status === 'rejected' && cred.rejection_reason && (
                    <div className="mt-2 text-xs text-red-800 dark:text-red-300 bg-red-50 dark:bg-red-950/30 p-2.5 rounded-lg border border-red-200 dark:border-red-800 flex items-start gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-destructive" />
                      <div>
                        <strong>Reason: </strong>
                        {cred.rejection_reason}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="shrink-0">
                <StatusBadge status={cred.status} className="text-[10px] h-4" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
