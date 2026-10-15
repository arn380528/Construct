'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { format } from 'date-fns';
import { acceptAgreement } from '@/lib/agreements/agreement-actions';
import { toast } from 'sonner';
import { Loader2, CheckCircle2 } from 'lucide-react';

interface AcceptancePanelProps {
  agreementId: string;
  isClient: boolean;
  clientAcceptedAt: string | null;
  clientAcceptedName: string | null;
  contractorAcceptedAt: string | null;
  contractorAcceptedName: string | null;
}

export function AcceptancePanel({
  agreementId,
  isClient,
  clientAcceptedAt,
  clientAcceptedName,
  contractorAcceptedAt,
  contractorAcceptedName,
}: AcceptancePanelProps) {
  const [fullName, setFullName] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const ownAcceptedAt = isClient ? clientAcceptedAt : contractorAcceptedAt;
  const ownAcceptedName = isClient ? clientAcceptedName : contractorAcceptedName;
  const otherAcceptedAt = isClient ? contractorAcceptedAt : clientAcceptedAt;
  const otherAcceptedName = isClient ? contractorAcceptedName : clientAcceptedName;
  const otherRole = isClient ? 'Contractor' : 'Client';

  const handleAccept = async () => {
    if (!fullName.trim() || !agreed) return;
    setIsSubmitting(true);
    const res = await acceptAgreement(agreementId, fullName.trim());
    if (res.ok) {
      toast.success('Agreement accepted');
    } else {
      toast.error(res.error || 'Failed to accept agreement');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Our Acceptance */}
      <Card className={ownAcceptedAt ? 'border-green-200 bg-green-50/50' : ''}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            Your Acceptance
            {ownAcceptedAt && <CheckCircle2 className="h-4 w-4 text-green-600" />}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {ownAcceptedAt ? (
            <div className="space-y-1 text-sm">
              <p>
                <span className="text-muted-foreground">Signed by:</span> {ownAcceptedName}
              </p>
              <p>
                <span className="text-muted-foreground">Date:</span> {format(new Date(ownAcceptedAt), 'PPP pp')}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Type your full legal name to sign</label>
                <Input 
                  placeholder="e.g. John Doe" 
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="terms" 
                  checked={agreed}
                  onCheckedChange={(c) => setAgreed(c === true)}
                  disabled={isSubmitting}
                />
                <label
                  htmlFor="terms"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  I have read and agree to the terms above
                </label>
              </div>
              <Button 
                className="w-full" 
                disabled={!fullName.trim() || !agreed || isSubmitting}
                onClick={handleAccept}
              >
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Accept Agreement
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Other Party's Acceptance */}
      <Card className={otherAcceptedAt ? 'border-green-200 bg-green-50/50' : ''}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            {otherRole}&apos;s Acceptance
            {otherAcceptedAt && <CheckCircle2 className="h-4 w-4 text-green-600" />}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {otherAcceptedAt ? (
            <div className="space-y-1 text-sm">
              <p>
                <span className="text-muted-foreground">Signed by:</span> {otherAcceptedName}
              </p>
              <p>
                <span className="text-muted-foreground">Date:</span> {format(new Date(otherAcceptedAt), 'PPP pp')}
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[100px] text-sm text-muted-foreground bg-muted/30 rounded-md border border-dashed">
              Not yet accepted
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
