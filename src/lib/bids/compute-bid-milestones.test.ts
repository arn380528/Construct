import { describe, it, expect } from 'vitest';
import { computeBidMilestones } from './compute-bid-milestones';

describe('computeBidMilestones', () => {
  it('handles even splits that sum correctly after floating point math', () => {
    const result = computeBidMilestones(300000, [
      { title: 'A', percentage: 33.33 },
      { title: 'B', percentage: 33.33 },
      { title: 'C', percentage: 33.34 },
    ]);
    expect(result.isValid).toBe(true);
    expect(result.milestones).toHaveLength(3);
    // 33.33% of 300,000 = 99990
    expect(result.milestones[0].amount).toBe(99990);
    expect(result.milestones[1].amount).toBe(99990);
    // 33.34% of 300,000 = 100020
    expect(result.milestones[2].amount).toBe(100020);
  });

  it('rejects splits that do not sum to 100', () => {
    const result = computeBidMilestones(300000, [
      { title: 'A', percentage: 40 },
      { title: 'B', percentage: 50 },
    ]);
    expect(result.isValid).toBe(false);
    expect(result.error).toMatch(/must sum to exactly 100/);
    expect(result.milestones).toHaveLength(0);
  });

  it('works with a single 100% milestone', () => {
    const result = computeBidMilestones(12345, [
      { title: 'All at once', percentage: 100 },
    ]);
    expect(result.isValid).toBe(true);
    // 12345 to nearest 10 = 12350
    expect(result.milestones[0].amount).toBe(12350);
  });

  it('rejects an empty array', () => {
    const result = computeBidMilestones(100000, []);
    expect(result.isValid).toBe(false);
    expect(result.error).toMatch(/At least one milestone is required/);
  });

  it('rounds amounts to the nearest 10', () => {
    const result = computeBidMilestones(10002, [
      { title: 'A', percentage: 50 },
      { title: 'B', percentage: 50 },
    ]);
    expect(result.isValid).toBe(true);
    // 50% of 10002 = 5001 -> rounds to 5000
    expect(result.milestones[0].amount).toBe(5000);
  });
});
