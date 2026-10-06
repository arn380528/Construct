import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { FileText, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';

export function CredentialStatusList({ credentials }: { credentials: any[] }) {
  if (!credentials || credentials.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6 text-center text-muted-foreground py-8">
          No credentials uploaded yet.
        </CardContent>
      </Card>
    );
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'rejected': return <XCircle className="h-5 w-5 text-red-500" />;
      default: return <Clock className="h-5 w-5 text-yellow-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved': return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Approved</Badge>;
      case 'rejected': return <Badge variant="destructive">Rejected</Badge>;
      default: return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Pending</Badge>;
    }
  };

  const formatType = (type: string) => {
    switch (type) {
      case 'id_proof': return 'ID Proof';
      case 'license': return 'Professional License';
      case 'insurance': return 'Insurance Certificate';
      default: return type;
    }
  };

  return (
    <div className="space-y-3">
      {credentials.map((cred) => (
        <Card key={cred.id}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="mt-1">
                  {getStatusIcon(cred.status)}
                </div>
                <div>
                  <div className="font-medium flex items-center gap-2">
                    {formatType(cred.type)}
                  </div>
                  <div className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                    <FileText className="h-3 w-3" />
                    Uploaded on {format(new Date(cred.created_at), 'MMM d, yyyy')}
                  </div>
                  
                  {cred.status === 'rejected' && cred.rejection_reason && (
                    <div className="mt-3 text-sm text-red-600 bg-red-50 p-2 rounded border border-red-100">
                      <strong>Reason: </strong>{cred.rejection_reason}
                    </div>
                  )}
                </div>
              </div>
              <div>
                {getStatusBadge(cred.status)}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
