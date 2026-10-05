/**
 * Rate table lookup and line item validation.
 * Server-only — fetches from Supabase.
 */
import { createClient } from '@/lib/supabase/server';

export interface RateRow {
  id: string;
  category_id: string;
  item_name: string;
  unit: string;
  rate_min: number;
  rate_max: number;
  city: string;
  notes: string | null;
}

/**
 * Fetch all rate table rows for a category and city.
 */
export async function getRateRowsForCategory(
  categoryId: string,
  city: string = 'Nagpur'
): Promise<RateRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('rate_table')
    .select('*')
    .eq('category_id', categoryId)
    .eq('city', city);

  if (error) {
    console.error('Failed to fetch rate table:', error.message);
    return [];
  }

  return (data || []) as RateRow[];
}

/**
 * Validate line items against the allowed set of rate table IDs.
 * Strips any items with unknown IDs and logs a warning.
 */
export function validateLineItems(
  items: Array<{ rate_table_id: string; quantity: number; rationale: string }>,
  allowedRateRows: RateRow[]
): {
  valid: Array<{ rate_table_id: string; quantity: number; rationale: string; rateRow: RateRow }>;
  dropped: string[];
} {
  const allowedIds = new Set(allowedRateRows.map((r) => r.id));
  const rateMap = new Map(allowedRateRows.map((r) => [r.id, r]));
  const valid: Array<{ rate_table_id: string; quantity: number; rationale: string; rateRow: RateRow }> = [];
  const dropped: string[] = [];

  for (const item of items) {
    if (allowedIds.has(item.rate_table_id)) {
      valid.push({
        ...item,
        rateRow: rateMap.get(item.rate_table_id)!,
      });
    } else {
      console.warn(`Dropped line item with unknown rate_table_id: ${item.rate_table_id}`);
      dropped.push(item.rate_table_id);
    }
  }

  return { valid, dropped };
}
