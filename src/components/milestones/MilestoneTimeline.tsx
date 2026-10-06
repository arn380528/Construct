'use client';

import { formatCurrency } from '@/lib/escrow/format-currency';
import { FundMilestoneDialog } from './FundMilestoneDialog';
import { SubmitProofForm } from './SubmitProofForm';
import { ApproveRejectPanel } from './ApproveRejectPanel';
import { DisputeButton } from './DisputeButton';
import { DisputeBanner } from './DisputeBanner';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, Circle, Clock, Info } from 'lucide-react';

interface MilestoneTimelineProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  milestones: any[];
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
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Project Milestones</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {isAllReleased && (
          <div className="bg-green-50 border border-green-200 text-green-800 rounded-md p-4 mb-6 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
            <div>
              <h4 className="font-semibold">Project Completed</h4>
              <p className="text-sm mt-1">
                All milestones have been released. Leave a review — coming soon.
              </p>
            </div>
          </div>
        )}

        <div className="relative border-l-2 border-muted ml-3 space-y-8 pb-4">
          {sortedMilestones.map((milestone, index) => {
            const isActionable = index === firstUnreleasedIndex;
            const status = milestone.status;
            const amount = parseFloat(milestone.amount);

            let StatusIcon = Circle;
            let statusColor = 'text-muted-foreground';
            let badgeVariant: 'default' | 'secondary' | 'outline' = 'secondary';
            const displayStatus = status;

            if (status === 'released') {
              StatusIcon = CheckCircle2;
              statusColor = 'text-green-600';
              badgeVariant = 'default';
            } else if (status === 'submitted') {
              StatusIcon = Clock;
              statusColor = 'text-amber-500';
              badgeVariant = 'outline';
            } else if (status === 'funded') {
              StatusIcon = Circle; // Could use another icon
              statusColor = 'text-blue-500';
              badgeVariant = 'default';
            }

            return (
              <div key={milestone.id} className="relative pl-6">
                <span className="absolute -left-[11px] top-1 bg-background">
                  <StatusIcon className={`h-5 w-5 ${statusColor}`} />
                </span>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div>
                    <h4 className={`font-medium ${!isActionable && status === 'pending' ? 'text-muted-foreground' : ''}`}>
                      {milestone.title}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      {milestone.description}
                    </p>
                  </div>
                  <div className="flex flex-col sm:items-end text-sm">
                    <span className="font-semibold">{formatCurrency(amount)}</span>
                    <Badge variant={badgeVariant} className="mt-1 w-fit capitalize">
                      {displayStatus}
                    </Badge>
                  </div>
                </div>

                {milestone.rejection_reason && (status === 'funded' || status === 'pending') && (
                  <div className="bg-red-50 text-red-800 text-sm p-3 rounded-md mb-3 flex items-start gap-2">
                    <Info className="h-4 w-4 mt-0.5 shrink-0" />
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
                      <p className="text-sm text-muted-foreground italic">
                        Waiting for client to fund this milestone.
                      </p>
                    )}

                    {isContractor && status === 'submitted' && (
                      <p className="text-sm text-muted-foreground italic">
                        Proof submitted. Waiting for client approval.
                      </p>
                    )}
                  </div>
                  )}
                  
                  {/* Dispute Action (Available on any milestone) */}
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
