/**
 * Bid milestone computations and validation (pure functions).
 */

export interface MilestoneSplit {
  title: string;
  percentage: number;
}

export interface ComputedBidMilestone extends MilestoneSplit {
  amount: number;
}

export interface BidMilestonesResult {
  isValid: boolean;
  error?: string;
  milestones: ComputedBidMilestone[];
}

/**
 * Validates that percentages sum to 100 and computes the ₹ amounts for a bid.
 * Amounts are rounded to the nearest ₹10.
 */
export function computeBidMilestones(price: number, split: MilestoneSplit[]): BidMilestonesResult {
  if (!split || split.length === 0) {
    return {
      isValid: false,
      error: 'At least one milestone is required.',
      milestones: [],
    };
  }

  const sum = split.reduce((acc, m) => acc + m.percentage, 0);

  if (Math.abs(sum - 100) > 0.01) {
    return {
      isValid: false,
      error: `Milestone percentages must sum to exactly 100 (current sum: ${sum.toFixed(1)}%).`,
      milestones: [],
    };
  }

  const milestones: ComputedBidMilestone[] = split.map((m) => {
    // Math.round((price * percentage / 100) / 10) * 10
    const rawAmount = (price * m.percentage) / 100;
    const roundedTo10 = Math.round(rawAmount / 10) * 10;
    
    return {
      title: m.title,
      percentage: m.percentage,
      amount: roundedTo10,
    };
  });

  return {
    isValid: true,
    milestones,
  };
}
