'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog';
import { resolveDispute } from '@/lib/disputes/dispute-actions';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { formatCurrency } from '@/lib/escrow/format-currency';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function DisputesTable({ disputes }: { disputes: any[] }) {
  const [activeTab, setActiveTab] = useState('open');
  const openDisputes = disputes.filter(d => d.disputed === true);
  const resolvedDisputes = disputes.filter(d => d.disputed === false && d.dispute_resolved_at);

  return (
    <Card>
      <CardContent className="p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="open">Open Disputes ({openDisputes.length})</TabsTrigger>
            <TabsTrigger value="resolved">Resolved</TabsTrigger>
          </TabsList>
          
          <TabsContent value="open" className="mt-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">Tender / Milestone</th>
                    <th className="text-left py-3 px-4 font-medium">Amount</th>
                    <th className="text-left py-3 px-4 font-medium">Raised By</th>
                    <th className="text-left py-3 px-4 font-medium w-1/3">Reason</th>
                    <th className="text-left py-3 px-4 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {openDisputes.map(d => (
                    <tr key={d.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="py-3 px-4">
                        <Link href={`/client/tenders/${d.tender_id}`} className="font-medium text-primary hover:underline">
                          {d.tenders?.title}
                        </Link>
                        <div className="text-xs text-muted-foreground mt-1">{d.title} (Seq: {d.seq})</div>
                      </td>
                      <td className="py-3 px-4">{formatCurrency(d.amount)}</td>
                      <td className="py-3 px-4">
                        {d.raised_by_profile?.full_name}
                        <div className="text-xs text-muted-foreground">{new Date(d.dispute_raised_at).toLocaleDateString()}</div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground italic">&quot;{d.dispute_reason}&quot;</td>
                      <td className="py-3 px-4">
                        <ResolveDisputeDialog milestoneId={d.id} />
                      </td>
                    </tr>
                  ))}
                  {openDisputes.length === 0 && (
                    <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">No open disputes.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="resolved" className="mt-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">Tender / Milestone</th>
                    <th className="text-left py-3 px-4 font-medium w-1/4">Reason</th>
                    <th className="text-left py-3 px-4 font-medium w-1/4">Resolution</th>
                    <th className="text-left py-3 px-4 font-medium">Resolved By</th>
                  </tr>
                </thead>
                <tbody>
                  {resolvedDisputes.map(d => (
                    <tr key={d.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="py-3 px-4">
                        <div className="font-medium">{d.tenders?.title}</div>
                        <div className="text-xs text-muted-foreground mt-1">{d.title}</div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground text-xs">{d.dispute_reason}</td>
                      <td className="py-3 px-4 font-medium text-xs">{d.dispute_resolution}</td>
                      <td className="py-3 px-4">
                        {d.resolved_by_profile?.full_name}
                        <div className="text-xs text-muted-foreground">{new Date(d.dispute_resolved_at).toLocaleDateString()}</div>
                      </td>
                    </tr>
                  ))}
                  {resolvedDisputes.length === 0 && (
                    <tr><td colSpan={4} className="py-8 text-center text-muted-foreground">No resolved disputes.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function ResolveDisputeDialog({ milestoneId }: { milestoneId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [resolution, setResolution] = useState('');

  const handleResolve = async () => {
    if (!resolution.trim()) {
      toast.error('Resolution note is required');
      return;
    }

    setIsPending(true);
    const result = await resolveDispute(milestoneId, resolution);
    setIsPending(false);

    if (result.ok) {
      toast.success('Dispute resolved successfully');
      setIsOpen(false);
      setResolution('');
    } else {
      toast.error(result.error || 'Failed to resolve dispute');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {/* @ts-expect-error - asChild is a valid Radix property */}
      <DialogTrigger asChild>
        <Button size="sm">Resolve</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Resolve Dispute</DialogTitle>
          <DialogDescription>
            Enter a resolution note. This will clear the dispute flag and be visible to both parties.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <Textarea
            placeholder="Action taken / Resolution note..."
            value={resolution}
            onChange={(e) => setResolution(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button onClick={handleResolve} disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Resolve Dispute
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
