import { AlertTriangle, Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface DisputeBannerProps {
  disputed?: boolean | null;
  disputeReason?: string | null;
  disputeRaisedAt?: string | null;
  disputeResolution?: string | null;
}

export function DisputeBanner({
  disputed,
  disputeReason,
  disputeRaisedAt,
  disputeResolution
}: DisputeBannerProps) {
  if (disputed) {
    return (
      <Alert variant="destructive" className="mt-4">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Flagged for admin review</AlertTitle>
        <AlertDescription className="text-sm mt-1">
          {disputeRaisedAt && `On ${new Date(disputeRaisedAt).toLocaleDateString()}: `}
          {disputeReason}
        </AlertDescription>
      </Alert>
    );
  }

  if (disputeResolution) {
    return (
      <Alert className="mt-4 bg-blue-50 border-blue-200 text-blue-800">
        <Info className="h-4 w-4 text-blue-600" />
        <AlertTitle className="text-blue-800">Resolved by admin</AlertTitle>
        <AlertDescription className="text-sm mt-1 text-blue-700">
          {disputeResolution}
        </AlertDescription>
      </Alert>
    );
  }

  return null;
}
