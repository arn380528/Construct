import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Clock, FileEdit, FileSignature } from 'lucide-react';

export function AgreementStatusBadge({ status }: { status: string }) {
  if (status === 'draft') {
    return (
      <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">
        <FileEdit className="mr-1 h-3 w-3" /> Draft
      </Badge>
    );
  }
  if (status === 'pending_acceptance') {
    return (
      <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
        <Clock className="mr-1 h-3 w-3" /> Pending Acceptance
      </Badge>
    );
  }
  if (status === 'active') {
    return (
      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
        <CheckCircle2 className="mr-1 h-3 w-3" /> Active Agreement
      </Badge>
    );
  }
  return null;
}
