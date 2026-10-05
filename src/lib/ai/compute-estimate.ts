/**
 * Pure compute function for estimates.
 * Gemini plans, code computes — this is the ONLY place totals are calculated.
 * All currency values are rounded to the nearest ₹10.
 */
import { CONTINGENCY_PCT } from '@/lib/constants/contingency';

export interface ValidatedLineItem {
  rate_table_id: string;
  quantity: number;
  rationale: string;
  rateRow: {
    id: string;
    item_name: string;
    unit: string;
    rate_min: number;
    rate_max: number;
    notes: string | null;
  };
}

export interface MilestoneInput {
  title: string;
  percentage: number;
}

export interface ComputedLineItem {
  rate_table_id: string;
  item_name: string;
  unit: string;
  quantity: number;
  rationale: string;
  rate_min: number;
  rate_max: number;
  line_total_min: number;
  line_total_max: number;
}

export interface ComputedMilestone {
  title: string;
  percentage: number;
  amount_min: number;
  amount_max: number;
}

export interface ComputedEstimate {
  lineItems: ComputedLineItem[];
  subtotalMin: number;
  subtotalMax: number;
  contingencyMin: number;
  contingencyMax: number;
  totalMin: number;
  totalMax: number;
  contingencyPct: number;
  milestones: ComputedMilestone[];
}

/**
 * Round to nearest ₹10.
 */
function roundTo10(n: number): number {
  return Math.round(n / 10) * 10;
}

/**
 * Normalize milestone percentages so they sum to exactly 100.
 * Scales proportionally if they don't quite add up.
 * Rule: if the sum is 0 or all percentages are 0, distribute equally.
 */
function normalizeMilestones(milestones: MilestoneInput[]): MilestoneInput[] {
  if (milestones.length === 0) return [];

  const sum = milestones.reduce((acc, m) => acc + m.percentage, 0);

  if (sum === 0) {
    // Distribute equally
    const equal = 100 / milestones.length;
    return milestones.map((m) => ({
      ...m,
      percentage: Math.round(equal * 100) / 100,
    }));
  }

  // Scale proportionally
  const factor = 100 / sum;
  const normalized = milestones.map((m) => ({
    ...m,
    percentage: Math.round(m.percentage * factor * 100) / 100,
  }));

  // Fix rounding drift: adjust the last milestone
  const newSum = normalized.reduce((acc, m) => acc + m.percentage, 0);
  const drift = 100 - newSum;
  if (Math.abs(drift) > 0.001 && normalized.length > 0) {
    normalized[normalized.length - 1].percentage += drift;
    normalized[normalized.length - 1].percentage =
      Math.round(normalized[normalized.length - 1].percentage * 100) / 100;
  }

  return normalized;
}

/**
 * Compute a full estimate from validated line items and milestones.
 */
export function computeEstimate(
  validatedItems: ValidatedLineItem[],
  milestoneInputs: MilestoneInput[],
  contingencyPct: number = CONTINGENCY_PCT
): ComputedEstimate {
  // Empty items → zeroed result
  if (validatedItems.length === 0) {
    const normalizedMs = normalizeMilestones(milestoneInputs);
    return {
      lineItems: [],
      subtotalMin: 0,
      subtotalMax: 0,
      contingencyMin: 0,
      contingencyMax: 0,
      totalMin: 0,
      totalMax: 0,
      contingencyPct,
      milestones: normalizedMs.map((m) => ({
        title: m.title,
        percentage: m.percentage,
        amount_min: 0,
        amount_max: 0,
      })),
    };
  }

  // Compute line totals
  const lineItems: ComputedLineItem[] = validatedItems.map((item) => {
    const lineTotalMin = roundTo10(item.quantity * item.rateRow.rate_min);
    const lineTotalMax = roundTo10(item.quantity * item.rateRow.rate_max);
    return {
      rate_table_id: item.rate_table_id,
      item_name: item.rateRow.item_name,
      unit: item.rateRow.unit,
      quantity: item.quantity,
      rationale: item.rationale,
      rate_min: item.rateRow.rate_min,
      rate_max: item.rateRow.rate_max,
      line_total_min: lineTotalMin,
      line_total_max: lineTotalMax,
    };
  });

  // Subtotals
  const subtotalMin = lineItems.reduce((acc, li) => acc + li.line_total_min, 0);
  const subtotalMax = lineItems.reduce((acc, li) => acc + li.line_total_max, 0);

  // Contingency
  const contingencyMin = roundTo10(subtotalMin * contingencyPct);
  const contingencyMax = roundTo10(subtotalMax * contingencyPct);

  // Grand totals
  const totalMin = roundTo10(subtotalMin + contingencyMin);
  const totalMax = roundTo10(subtotalMax + contingencyMax);

  // Milestones
  const normalizedMs = normalizeMilestones(milestoneInputs);
  const milestones: ComputedMilestone[] = normalizedMs.map((m) => ({
    title: m.title,
    percentage: m.percentage,
    amount_min: roundTo10((totalMin * m.percentage) / 100),
    amount_max: roundTo10((totalMax * m.percentage) / 100),
  }));

  return {
    lineItems,
    subtotalMin,
    subtotalMax,
    contingencyMin,
    contingencyMax,
    totalMin,
    totalMax,
    contingencyPct,
    milestones,
  };
}
