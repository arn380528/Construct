'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Info, FileSignature } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { ChatThread } from './ChatThread';
import { MessageComposer } from './MessageComposer';
import { ChatContextPanel } from './ChatContextPanel';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import type { TenderStatus } from '@/types/database';

interface ChatContainerProps {
  bidId: string;
  currentUserId: string;
  tenderId: string;
  tenderTitle: string;
  tenderStatus: TenderStatus;
  bidAmount?: number | null;
  counterpartName: string;
  counterpartRole: 'Client' | 'Contractor';
  isCounterpartVerified?: boolean;
  backHref: string;
  agreementHref: string;
  tenderHref: string;
}

export function ChatContainer({
  bidId,
  currentUserId,
  tenderId,
  tenderTitle,
  tenderStatus,
  bidAmount,
  counterpartName,
  counterpartRole,
  isCounterpartVerified,
  backHref,
  agreementHref,
  tenderHref,
}: ChatContainerProps) {
  const [showContext, setShowContext] = useState(true);

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-background">
      {/* Chat Header */}
      <div className="h-16 shrink-0 border-b border-border bg-card px-4 md:px-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={backHref}
            className={buttonVariants({
              variant: 'ghost',
              size: 'icon',
              className: 'h-9 w-9 shrink-0 text-muted-foreground hover:text-foreground',
            })}
            aria-label="Back to tender"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-sm md:text-base font-semibold text-foreground truncate">
              {counterpartName}
            </h1>
            <p className="text-xs text-muted-foreground truncate max-w-[200px] sm:max-w-md">
              Re: {tenderTitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {tenderStatus === 'awarded' && (
            <Link
              href={agreementHref}
              className={buttonVariants({
                size: 'sm',
                className: 'gap-1.5 text-xs h-8 px-3 shrink-0 hidden sm:inline-flex',
              })}
            >
              <FileSignature className="h-3.5 w-3.5" />
              <span>Agreement</span>
            </Link>
          )}

          {/* Mobile Sheet Trigger */}
          <div className="lg:hidden">
            <Sheet>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-muted-foreground"
                    aria-label="View project details"
                  >
                    <Info className="h-4 w-4" />
                  </Button>
                }
              />
              <SheetContent side="right" className="p-0 w-80">
                <SheetHeader className="p-4 border-b border-border">
                  <SheetTitle className="text-sm font-semibold">Project Details</SheetTitle>
                </SheetHeader>
                <ChatContextPanel
                  tenderId={tenderId}
                  tenderTitle={tenderTitle}
                  tenderStatus={tenderStatus}
                  bidAmount={bidAmount}
                  counterpartName={counterpartName}
                  counterpartRole={counterpartRole}
                  isCounterpartVerified={isCounterpartVerified}
                  agreementHref={agreementHref}
                  tenderHref={tenderHref}
                />
              </SheetContent>
            </Sheet>
          </div>

          {/* Desktop Toggle Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowContext(!showContext)}
            className="hidden lg:inline-flex h-9 w-9 text-muted-foreground hover:text-foreground"
            aria-label="Toggle details panel"
          >
            <Info className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Chat Stream & Composer */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <ChatThread
            bidId={bidId}
            currentUserId={currentUserId}
            otherPartyName={counterpartName}
          />
          <MessageComposer bidId={bidId} />
        </div>

        {/* Desktop Context Panel */}
        {showContext && (
          <aside className="hidden lg:flex h-full">
            <ChatContextPanel
              tenderId={tenderId}
              tenderTitle={tenderTitle}
              tenderStatus={tenderStatus}
              bidAmount={bidAmount}
              counterpartName={counterpartName}
              counterpartRole={counterpartRole}
              isCounterpartVerified={isCounterpartVerified}
              agreementHref={agreementHref}
              tenderHref={tenderHref}
            />
          </aside>
        )}
      </div>
    </div>
  );
}
