import type { FormField } from './schema-types';

/**
 * Evaluates whether a field should be visible based on its `showIf` condition
 * and the current form values.
 *
 * Hidden fields are NOT validated and NOT saved (strip them from the payload).
 */
export function isFieldVisible(
  field: FormField,
  values: Record<string, unknown>
): boolean {
  if (!field.showIf) return true;

  const { key, equals, in: inList } = field.showIf;
  const currentValue = values[key];

  if (equals !== undefined) {
    // Boolean comparison: handle string "true"/"false" from form inputs
    if (typeof equals === 'boolean') {
      return currentValue === equals || currentValue === String(equals);
    }
    return currentValue === equals || String(currentValue) === String(equals);
  }

  if (inList !== undefined) {
    return inList.some((v) => {
      if (typeof v === 'boolean') {
        return currentValue === v || currentValue === String(v);
      }
      return currentValue === v || String(currentValue) === String(v);
    });
  }

  // No condition specified, show by default
  return true;
}

/**
 * Strips hidden fields from a values object.
 * Returns a new object with only visible field values.
 */
export function stripHiddenFields(
  fields: FormField[],
  values: Record<string, unknown>
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const field of fields) {
    if (isFieldVisible(field, values) && values[field.key] !== undefined) {
      result[field.key] = values[field.key];
    }
  }

  return result;
}
