import { describe, it, expect } from 'vitest';
import { computeEstimate, type ValidatedLineItem, type MilestoneInput } from './compute-estimate';

function makeItem(overrides: Partial<ValidatedLineItem> = {}): ValidatedLineItem {
  return {
    rate_table_id: 'test-id-1',
    quantity: 100,
    rationale: 'Test',
    rateRow: {
      id: 'test-id-1',
      item_name: 'Cement',
      unit: 'bag',
      rate_min: 380,
      rate_max: 420,
      notes: null,
    },
    ...overrides,
  };
}

describe('computeEstimate', () => {
  it('computes correct totals for a small fixed input', () => {
    const items: ValidatedLineItem[] = [
      makeItem({ quantity: 10, rateRow: { id: 'a', item_name: 'Cement', unit: 'bag', rate_min: 100, rate_max: 200, notes: null } }),
      makeItem({ rate_table_id: 'b', quantity: 5, rateRow: { id: 'b', item_name: 'Steel', unit: 'kg', rate_min: 50, rate_max: 80, notes: null } }),
    ];
    const milestones: MilestoneInput[] = [
      { title: 'Phase 1', percentage: 50 },
      { title: 'Phase 2', percentage: 50 },
    ];
    const result = computeEstimate(items, milestones);

    // line 1: 10*100=1000, 10*200=2000
    // line 2: 5*50=250, 5*80=400
    // subtotal: 1250, 2400
    // contingency 8%: 100, 190 (rounded to 10)
    // total: 1350, 2590 (rounded to 10)
    expect(result.subtotalMin).toBe(1000 + 250);
    expect(result.subtotalMax).toBe(2000 + 400);
    expect(result.contingencyPct).toBe(0.08);
    expect(result.totalMin).toBe(result.subtotalMin + result.contingencyMin);
    expect(result.totalMax).toBe(result.subtotalMax + result.contingencyMax);
    // All totals should be multiples of 10
    expect(result.totalMin % 10).toBe(0);
    expect(result.totalMax % 10).toBe(0);
  });

  it('applies contingency correctly', () => {
    const items: ValidatedLineItem[] = [
      makeItem({ quantity: 100, rateRow: { id: 'a', item_name: 'X', unit: 'u', rate_min: 100, rate_max: 100, notes: null } }),
    ];
    // subtotal: 10000, 10000
    // contingency 8%: 800
    // total: 10800
    const result = computeEstimate(items, [{ title: 'All', percentage: 100 }], 0.08);
    expect(result.subtotalMin).toBe(10000);
    expect(result.contingencyMin).toBe(800);
    expect(result.totalMin).toBe(10800);
  });

  it('normalizes milestone percentages that do not sum to 100', () => {
    const items: ValidatedLineItem[] = [
      makeItem({ quantity: 10, rateRow: { id: 'a', item_name: 'X', unit: 'u', rate_min: 1000, rate_max: 1000, notes: null } }),
    ];
    // Milestones sum to 80, not 100
    const milestones: MilestoneInput[] = [
      { title: 'A', percentage: 40 },
      { title: 'B', percentage: 40 },
    ];
    const result = computeEstimate(items, milestones);

    const pctSum = result.milestones.reduce((acc, m) => acc + m.percentage, 0);
    expect(Math.abs(pctSum - 100)).toBeLessThan(0.01);
    expect(result.milestones[0].percentage).toBe(50);
    expect(result.milestones[1].percentage).toBe(50);
  });

  it('handles empty line-item list without throwing', () => {
    const milestones: MilestoneInput[] = [
      { title: 'A', percentage: 50 },
      { title: 'B', percentage: 50 },
    ];
    const result = computeEstimate([], milestones);

    expect(result.lineItems).toHaveLength(0);
    expect(result.totalMin).toBe(0);
    expect(result.totalMax).toBe(0);
    expect(result.milestones).toHaveLength(2);
    expect(result.milestones[0].amount_min).toBe(0);
  });

  it('rounds currency to nearest ₹10', () => {
    const items: ValidatedLineItem[] = [
      makeItem({
        quantity: 3,
        rateRow: { id: 'a', item_name: 'X', unit: 'u', rate_min: 123, rate_max: 456, notes: null },
      }),
    ];
    const result = computeEstimate(items, [{ title: 'All', percentage: 100 }]);

    // 3*123 = 369 -> round to 370
    // 3*456 = 1368 -> round to 1370
    expect(result.lineItems[0].line_total_min).toBe(370);
    expect(result.lineItems[0].line_total_max).toBe(1370);
    expect(result.totalMin % 10).toBe(0);
    expect(result.totalMax % 10).toBe(0);
  });

  it('handles milestones with zero percentages by distributing equally', () => {
    const items: ValidatedLineItem[] = [
      makeItem({ quantity: 10, rateRow: { id: 'a', item_name: 'X', unit: 'u', rate_min: 100, rate_max: 100, notes: null } }),
    ];
    const milestones: MilestoneInput[] = [
      { title: 'A', percentage: 0 },
      { title: 'B', percentage: 0 },
    ];
    const result = computeEstimate(items, milestones);

    expect(result.milestones[0].percentage).toBe(50);
    expect(result.milestones[1].percentage).toBe(50);
  });

  it('handles custom contingency percentage', () => {
    const items: ValidatedLineItem[] = [
      makeItem({ quantity: 100, rateRow: { id: 'a', item_name: 'X', unit: 'u', rate_min: 100, rate_max: 100, notes: null } }),
    ];
    const result = computeEstimate(items, [{ title: 'All', percentage: 100 }], 0.10);
    expect(result.contingencyPct).toBe(0.10);
    expect(result.contingencyMin).toBe(1000); // 10000 * 0.10
  });
});
