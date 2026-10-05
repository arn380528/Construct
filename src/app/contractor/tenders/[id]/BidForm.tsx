'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { MilestoneSplitEditor, type MilestoneItem } from '@/components/tender/MilestoneSplitEditor';
import { computeBidMilestones } from '@/lib/bids/compute-bid-milestones';
import { submitBid, updateBid, withdrawBid } from '../../bids/actions';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import type { BidStatus } from '@/types/database';

interface BidFormProps {
  tenderId: string;
  initialMilestones: MilestoneItem[];
  existingBid?: {
    id: string;
    price: number;
    timeline_days: number;
    note: string | null;
    proposed_milestones: MilestoneItem[];
    status: BidStatus;
  } | null;
}

export function BidForm({ tenderId, initialMilestones, existingBid }: BidFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const [price, setPrice] = useState<number | ''>(existingBid?.price ?? '');
  const [timeline, setTimeline] = useState<number | ''>(existingBid?.timeline_days ?? '');
  const [note, setNote] = useState(existingBid?.note ?? '');
  const [milestones, setMilestones] = useState<MilestoneItem[]>(
    existingBid?.proposed_milestones ?? initialMilestones
  );

  const isReadOnly = existingBid && existingBid.status !== 'submitted';
  const computedMilestones = typeof price === 'number' && price > 0 ? computeBidMilestones(price, milestones) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof price !== 'number' || price <= 0) return toast.error('Valid price required');
    if (typeof timeline !== 'number' || timeline <= 0) return toast.error('Valid timeline required');
    if (computedMilestones && !computedMilestones.isValid) return toast.error(computedMilestones.error);

    startTransition(async () => {
      let res;
      if (existingBid) {
        res = await updateBid(existingBid.id, { price, timeline_days: timeline, note, proposed_milestones: milestones });
      } else {
        res = await submitBid(tenderId, { price, timeline_days: timeline, note, proposed_milestones: milestones });
      }

      if (res.ok) {
        toast.success(existingBid ? 'Bid updated successfully!' : 'Bid submitted successfully!');
        router.refresh();
      } else {
        toast.error(res.error || 'Failed to submit bid');
      }
    });
  };

  const handleWithdraw = () => {
    if (!existingBid) return;
    if (!confirm('Are you sure you want to withdraw this bid?')) return;
    
    setIsWithdrawing(true);
    startTransition(async () => {
      const res = await withdrawBid(existingBid.id);
      if (res.ok) {
        toast.success('Bid withdrawn');
        router.refresh();
      } else {
        toast.error(res.error || 'Failed to withdraw bid');
        setIsWithdrawing(false);
      }
    });
  };

  if (isReadOnly) {
    return (
      <div className="bg-muted/30 border rounded-lg p-6 space-y-6">
        <h3 className="font-semibold text-lg border-b pb-2">Your Bid (Read-Only)</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground block mb-1">Price</span>
            <span className="font-medium">₹{existingBid.price.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-muted-foreground block mb-1">Timeline</span>
            <span className="font-medium">{existingBid.timeline_days} days</span>
          </div>
        </div>
        {existingBid.note && (
          <div>
            <span className="text-muted-foreground block mb-1 text-sm">Note</span>
            <p className="text-sm bg-background border p-3 rounded-md">{existingBid.note}</p>
          </div>
        )}
        <MilestoneSplitEditor value={existingBid.proposed_milestones} onChange={() => {}} readOnly={true} />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-card border rounded-lg p-6 space-y-8">
      <div className="space-y-1">
        <h3 className="font-semibold text-lg">{existingBid ? 'Edit your bid' : 'Submit your bid'}</h3>
        <p className="text-sm text-muted-foreground">Propose your price and payment schedule.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="price">Total Price (₹)</Label>
          <Input
            id="price"
            type="number"
            min={1}
            required
            value={price}
            onChange={(e) => setPrice(parseFloat(e.target.value) || '')}
            placeholder="e.g. 150000"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="timeline">Estimated Timeline (Days)</Label>
          <Input
            id="timeline"
            type="number"
            min={1}
            required
            value={timeline}
            onChange={(e) => setTimeline(parseInt(e.target.value, 10) || '')}
            placeholder="e.g. 45"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="note">Message to Client (Optional)</Label>
        <Textarea
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Clarifications, why you're a good fit, etc."
          maxLength={1000}
          className="h-24"
        />
        <div className="text-xs text-muted-foreground text-right">{note.length} / 1000</div>
      </div>

      <div className="space-y-4 pt-4 border-t">
        <MilestoneSplitEditor value={milestones} onChange={setMilestones} />
        
        {/* Live Preview of amounts */}
        {computedMilestones?.isValid && computedMilestones.milestones.length > 0 && typeof price === 'number' && (
          <div className="bg-muted p-4 rounded-lg space-y-2 text-sm">
            <h4 className="font-medium mb-3 text-muted-foreground">Payment Schedule Preview</h4>
            {computedMilestones.milestones.map((m, i) => (
              <div key={i} className="flex justify-between">
                <span>{m.title} <span className="text-muted-foreground">({m.percentage}%)</span></span>
                <span className="font-medium tabular-nums">₹{m.amount.toLocaleString()}</span>
              </div>
            ))}
            <div className="flex justify-between border-t pt-2 mt-2 font-bold">
              <span>Total</span>
              <span>₹{price.toLocaleString()}</span>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3 pt-4">
        {existingBid && existingBid.status === 'submitted' && (
          <Button
            type="button"
            variant="destructive"
            onClick={handleWithdraw}
            disabled={isPending || isWithdrawing}
          >
            {isWithdrawing && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Withdraw Bid
          </Button>
        )}
        <Button type="submit" disabled={isPending || isWithdrawing}>
          {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {existingBid ? 'Update Bid' : 'Submit Bid'}
        </Button>
      </div>
    </form>
  );
}
