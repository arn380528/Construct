import Link from 'next/link';
import { StatusBadge } from '@/components/ui/status-badge';
import { buttonVariants } from '@/components/ui/button';
import { formatCurrency } from '@/lib/constants/format';
import { FileSignature, ExternalLink, ShieldCheck, IndianRupee } from 'lucide-react';
import type { TenderStatus } from '@/types/database';

interface ChatContextPanelProps {
  tenderId?: string;
  tenderTitle: string;
  tenderStatus: TenderStatus;
  bidAmount?: number | null;
  counterpartName: string;
  counterpartRole: 'Client' | 'Contractor';
  isCounterpartVerified?: boolean;
  agreementHref: string;
  tenderHref: string;
}

export function ChatContextPanel({
  tenderTitle,
  tenderStatus,
  bidAmount,
  counterpartName,
  counterpartRole,
  isCounterpartVerified,
  agreementHref,
  tenderHref,
}: ChatContextPanelProps) {
  return (
    <div className="w-80 shrink-0 border-l border-border bg-card p-5 flex flex-col gap-6 overflow-y-auto">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Project Summary
        </h3>
        <p className="text-sm font-semibold text-foreground line-clamp-2 mb-2">
          {tenderTitle}
        </p>
        <div className="flex items-center gap-2">
          <StatusBadge status={tenderStatus} />
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          {counterpartRole}
        </h3>
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xs">
            {counterpartName ? counterpartName.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground truncate">
              {counterpartName}
            </p>
            {isCounterpartVerified && (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                <ShieldCheck className="h-3 w-3" /> Verified Contractor
              </span>
            )}
          </div>
        </div>
      </div>

      {bidAmount != null && (
        <div className="border-t border-border pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            Awarded Bid Amount
          </h3>
          <p className="text-xl font-bold tracking-tight text-foreground tabular-nums flex items-center">
            <IndianRupee className="h-5 w-5 mr-0.5" />
            {formatCurrency(bidAmount).replace('₹', '')}
          </p>
        </div>
      )}

      <div className="border-t border-border pt-4 mt-auto flex flex-col gap-2">
        <Link
          href={agreementHref}
          className={buttonVariants({
            variant: tenderStatus === 'awarded' ? 'default' : 'outline',
            size: 'sm',
            className: 'w-full gap-2 justify-center',
          })}
        >
          <FileSignature className="h-4 w-4" />
          <span>View Agreement</span>
        </Link>
        <Link
          href={tenderHref}
          className={buttonVariants({
            variant: 'ghost',
            size: 'sm',
            className: 'w-full gap-2 justify-center text-muted-foreground hover:text-foreground',
          })}
        >
          <ExternalLink className="h-4 w-4" />
          <span>View Full Tender</span>
        </Link>
      </div>
    </div>
  );
}
