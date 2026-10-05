'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Trash2, AlertTriangle, Check, Loader2 } from 'lucide-react';
import { saveEstimateEdits, publishTender } from './publish-actions';
import { toast } from 'sonner';
import { MilestoneSplitEditor, type MilestoneItem } from '@/components/tender/MilestoneSplitEditor';
import type { ComputedEstimate, ComputedLineItem, ComputedMilestone } from '@/lib/ai/compute-estimate';

interface EstimateTableProps {
  tenderId: string;
  initialEstimate: ComputedEstimate & { assumptions: string[]; durationDaysMin?: number; durationDaysMax?: number };
  onPublished: () => void;
}

export function EstimateTable({ tenderId, initialEstimate, onPublished }: EstimateTableProps) {
  const [estimate, setEstimate] = useState(initialEstimate);
  const [lineItems, setLineItems] = useState<ComputedLineItem[]>(initialEstimate.lineItems);
  const [milestones, setMilestones] = useState<ComputedMilestone[]>(initialEstimate.milestones);

  const [isPending, startTransition] = useTransition();
  const [isPublishing, setIsPublishing] = useState(false);

  // Recompute purely for UI display (truth comes from server on save)
  const computeClientSide = (lines: ComputedLineItem[], ms: ComputedMilestone[]) => {
    const subMin = lines.reduce((acc, li) => acc + (li.quantity * li.rate_min), 0);
    const subMax = lines.reduce((acc, li) => acc + (li.quantity * li.rate_max), 0);
    const cMin = subMin * estimate.contingencyPct;
    const cMax = subMax * estimate.contingencyPct;
    const tMin = subMin + cMin;
    const tMax = subMax + cMax;

    setEstimate((prev) => ({
      ...prev,
      subtotalMin: subMin,
      subtotalMax: subMax,
      contingencyMin: cMin,
      contingencyMax: cMax,
      totalMin: tMin,
      totalMax: tMax,
    }));
  };

  const handleQuantityChange = (index: number, newQty: number) => {
    if (newQty < 0) return;
    const updated = [...lineItems];
    updated[index].quantity = newQty;
    updated[index].line_total_min = newQty * updated[index].rate_min;
    updated[index].line_total_max = newQty * updated[index].rate_max;
    setLineItems(updated);
    computeClientSide(updated, milestones);
  };

  const handleRemoveItem = (index: number) => {
    const updated = lineItems.filter((_, i) => i !== index);
    setLineItems(updated);
    computeClientSide(updated, milestones);
  };

  const handleMilestonesChange = (updated: MilestoneItem[]) => {
    const newMs: ComputedMilestone[] = updated.map((u, i) => {
      const existing = milestones[i] || { amount_min: 0, amount_max: 0 };
      return {
        title: u.title,
        percentage: u.percentage,
        amount_min: existing.amount_min,
        amount_max: existing.amount_max,
      };
    });
    setMilestones(newMs);
  };

  const milestoneSum = milestones.reduce((acc, m) => acc + m.percentage, 0);
  const isValidMilestones = Math.abs(milestoneSum - 100) < 0.01;

  const handleSave = () => {
    startTransition(async () => {
      const res = await saveEstimateEdits(
        tenderId,
        lineItems.map((li) => ({ rate_table_id: li.rate_table_id, quantity: li.quantity, rationale: li.rationale })),
        milestones.map((m) => ({ title: m.title, percentage: m.percentage }))
      );

      if (res.ok) {
        toast.success('Estimate updated & totals recomputed');
      } else {
        toast.error(res.error || 'Failed to save');
      }
    });
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    // Must save any pending edits first
    const saveRes = await saveEstimateEdits(
      tenderId,
      lineItems.map((li) => ({ rate_table_id: li.rate_table_id, quantity: li.quantity, rationale: li.rationale })),
      milestones.map((m) => ({ title: m.title, percentage: m.percentage }))
    );

    if (!saveRes.ok) {
      toast.error('Failed to save before publishing');
      setIsPublishing(false);
      return;
    }

    const pubRes = await publishTender(tenderId);
    if (pubRes.ok) {
      toast.success('Tender published successfully!');
      onPublished();
    } else {
      toast.error(pubRes.error || 'Failed to publish');
      setIsPublishing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Disclaimer */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg p-4 flex gap-3 text-amber-800 dark:text-amber-200 text-sm">
        <AlertTriangle className="h-5 w-5 shrink-0" />
        <div>
          <strong>Indicative Estimate Only</strong>
          <p className="mt-1 opacity-90">
            This AI-generated estimate is based on general market rates. Final quotes from contractors may vary based on site conditions, specific brand choices, and material quality.
          </p>
        </div>
      </div>

      {/* Assumptions */}
      {estimate.assumptions.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Assumptions</h3>
          <ul className="list-disc pl-5 text-sm space-y-1 text-muted-foreground">
            {estimate.assumptions.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Line Items */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Line Items</h3>
        </div>
        
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr className="text-left text-muted-foreground">
                <th className="p-3 font-medium">Item</th>
                <th className="p-3 font-medium w-32">Qty</th>
                <th className="p-3 font-medium">Unit</th>
                <th className="p-3 font-medium">Rate Range (₹)</th>
                <th className="p-3 font-medium text-right w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {lineItems.map((item, i) => (
                <tr key={i} className="hover:bg-muted/30">
                  <td className="p-3">
                    <p className="font-medium">{item.item_name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.rationale}</p>
                  </td>
                  <td className="p-3">
                    <Input
                      type="number"
                      min={0}
                      step={0.1}
                      value={item.quantity}
                      onChange={(e) => handleQuantityChange(i, parseFloat(e.target.value) || 0)}
                      className="h-8 w-24"
                    />
                  </td>
                  <td className="p-3 text-muted-foreground">{item.unit}</td>
                  <td className="p-3 tabular-nums">
                    {item.rate_min.toLocaleString()} – {item.rate_max.toLocaleString()}
                  </td>
                  <td className="p-3 text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleRemoveItem(i)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
              {lineItems.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-muted-foreground">
                    No items in estimate.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Totals Grid */}
      <div className="grid grid-cols-2 gap-4">
        {/* Milestones */}
        <MilestoneSplitEditor
          value={milestones}
          onChange={handleMilestonesChange}
        />

        {/* Cost Summary */}
        <div className="bg-primary/5 rounded-lg p-5 space-y-4">
          <h3 className="font-semibold">Estimated Cost Range</h3>
          <div className="space-y-2 text-sm tabular-nums">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>₹{Math.round(estimate.subtotalMin).toLocaleString()} – ₹{Math.round(estimate.subtotalMax).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Contingency ({(estimate.contingencyPct * 100).toFixed(0)}%)</span>
              <span>₹{Math.round(estimate.contingencyMin).toLocaleString()} – ₹{Math.round(estimate.contingencyMax).toLocaleString()}</span>
            </div>
            <div className="pt-2 border-t flex justify-between font-bold text-lg">
              <span>Total</span>
              <span>₹{Math.round(estimate.totalMin).toLocaleString()} – ₹{Math.round(estimate.totalMax).toLocaleString()}</span>
            </div>
          </div>
          {estimate.durationDaysMin && (
            <div className="pt-4 border-t text-sm text-muted-foreground">
              <strong>Est. Duration:</strong> {estimate.durationDaysMin} – {estimate.durationDaysMax} days
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button variant="outline" onClick={handleSave} disabled={isPending || isPublishing}>
          {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Save changes
        </Button>
        <Button
          onClick={handlePublish}
          disabled={!isValidMilestones || lineItems.length === 0 || isPending || isPublishing}
          className="gap-2"
        >
          {isPublishing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
          Publish Tender
        </Button>
      </div>
    </div>
  );
}
