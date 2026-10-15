'use client';

import { formatCurrency } from '@/lib/escrow/format-currency';
import { FundMilestoneDialog } from './FundMilestoneDialog';
import { SubmitProofForm } from './SubmitProofForm';
import { ApproveRejectPanel } from './ApproveRejectPanel';
import { DisputeButton } from './DisputeButton';
import { DisputeBanner } from './DisputeBanner';
import { StatusBadge } from '@/components/ui/status-badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, Circle, Clock, AlertTriangle } from 'lucide-react';

interface MilestoneItem {
  id: string;
  seq: number;
  title: string;
  description: string;
  amount: string | number;
  status: string;
  rejection_reason?: string | null;
  disputed?: boolean;
  dispute_reason?: string | null;
  dispute_raised_at?: string | null;
  dispute_resolution?: string | null;
  proof_paths?: string[];
}

interface MilestoneTimelineProps {
  milestones: MilestoneItem[];
  tenderId: string;
  isContractor: boolean;
  walletBalance: number;
  signedProofUrls: Record<string, string[]>;
}

export function MilestoneTimeline({
  milestones,
  tenderId,
  isContractor,
  walletBalance,
  signedProofUrls,
}: MilestoneTimelineProps) {
  if (!milestones || milestones.length === 0) return null;

  const sortedMilestones = [...milestones].sort((a, b) => a.seq - b.seq);
  const firstUnreleasedIndex = sortedMilestones.findIndex((m) => m.status !== 'released');
  const isAllReleased = firstUnreleasedIndex === -1;

  return (
    <Card className="border border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">Project Escrow Milestones</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {isAllReleased && (
          <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-lg p-4 mb-6 flex items-start gap-3 text-xs">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
            <div>
              <h4 className="font-semibold text-sm">Project Milestones Fully Released</h4>
              <p className="mt-0.5 opacity-90">
                All milestone payments have been approved and released to the contractor.
              </p>
            </div>
          </div>
        )}

        <div className="relative border-l-2 border-border ml-3 space-y-8 pb-4">
          {sortedMilestones.map((milestone, index) => {
            const isActionable = index === firstUnreleasedIndex;
            const status = milestone.status;
            const amount = typeof milestone.amount === 'number' ? milestone.amount : parseFloat(milestone.amount);

            let StatusIcon = Circle;
            let statusColor = 'text-muted-foreground';

            if (status === 'released') {
              StatusIcon = CheckCircle2;
              statusColor = 'text-emerald-600 dark:text-emerald-400';
            } else if (status === 'submitted') {
              StatusIcon = Clock;
              statusColor = 'text-amber-500';
            } else if (status === 'funded') {
              StatusIcon = Circle;
              statusColor = 'text-accent';
            }

            return (
              <div key={milestone.id} className="relative pl-6">
                <span className="absolute -left-[11px] top-1 bg-background">
                  <StatusIcon className={`h-5 w-5 ${statusColor}`} />
                </span>

                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-2">
                  <div className="space-y-0.5">
                    <h4 className={`text-sm font-semibold ${!isActionable && status === 'pending' ? 'text-muted-foreground' : 'text-foreground'}`}>
                      {milestone.title}
                    </h4>
                    {milestone.description && (
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {milestone.description}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1 shrink-0">
                    <span className="font-bold text-sm tabular-nums text-foreground">
                      {formatCurrency(amount)}
                    </span>
                    <StatusBadge status={status} className="text-[10px] h-4" />
                  </div>
                </div>

                {milestone.rejection_reason && (status === 'funded' || status === 'pending') && (
                  <div className="bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800 text-xs p-3 rounded-lg mb-3 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-destructive" />
                    <div>
                      <span className="font-semibold">Revision requested: </span>
                      {milestone.rejection_reason}
                    </div>
                  </div>
                )}

                <DisputeBanner
                  disputed={milestone.disputed}
                  disputeReason={milestone.dispute_reason}
                  disputeRaisedAt={milestone.dispute_raised_at}
                  disputeResolution={milestone.dispute_resolution}
                />

                {/* Actions */}
                <div className="mt-4 flex flex-col gap-2">
                  {isActionable && (
                    <div className="space-y-4">
                      {!isContractor && status === 'pending' && (
                        <FundMilestoneDialog
                          milestoneId={milestone.id}
                          amount={amount}
                          walletBalance={walletBalance}
                        />
                      )}

                      {isContractor && status === 'funded' && (
                        <SubmitProofForm
                          milestoneId={milestone.id}
                          tenderId={tenderId}
                        />
                      )}

                      {!isContractor && status === 'submitted' && (
                        <ApproveRejectPanel
                          milestoneId={milestone.id}
                          proofUrls={signedProofUrls[milestone.id] || []}
                        />
                      )}

                      {isContractor && status === 'pending' && (
                        <p className="text-xs text-muted-foreground italic">
                          Waiting for client to fund this milestone into escrow.
                        </p>
                      )}

                      {isContractor && status === 'submitted' && (
                        <p className="text-xs text-muted-foreground italic">
                          Proof submitted. Waiting for client approval to release payment.
                        </p>
                      )}
                    </div>
                  )}

                  {!milestone.disputed && !milestone.dispute_resolution && status !== 'pending' && (
                    <div className="mt-2">
                      <DisputeButton milestoneId={milestone.id} />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
