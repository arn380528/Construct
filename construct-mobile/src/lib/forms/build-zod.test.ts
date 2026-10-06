import { describe, it, expect } from 'vitest';
import { buildDetailsSchema } from './build-zod';
import { isFieldVisible, stripHiddenFields } from './visibility';
import type { FormSchema, FormField } from './schema-types';

const testSchema: FormSchema = {
  version: 1,
  fields: [
    { key: 'area_sqft', label: 'Area', type: 'number', required: true, min: 100, unit: 'sq ft' },
    { key: 'description', label: 'Description', type: 'textarea' },
    {
      key: 'finish',
      label: 'Finish',
      type: 'select',
      required: true,
      options: [
        { value: 'basic', label: 'Basic' },
        { value: 'standard', label: 'Standard' },
        { value: 'premium', label: 'Premium' },
      ],
    },
    {
      key: 'scope',
      label: 'Scope',
      type: 'radio',
      options: [
        { value: 'turnkey', label: 'Turnkey' },
        { value: 'labour_only', label: 'Labour only' },
      ],
    },
    {
      key: 'areas',
      label: 'Areas',
      type: 'multiselect',
      required: true,
      options: [
        { value: 'kitchen', label: 'Kitchen' },
        { value: 'bathroom', label: 'Bathroom' },
        { value: 'bedroom', label: 'Bedroom' },
      ],
    },
    { key: 'is_urgent', label: 'Urgent', type: 'boolean' },
    {
      key: 'gate_width_ft',
      label: 'Gate width',
      type: 'number',
      unit: 'ft',
      showIf: { key: 'include_gate', equals: true },
    },
    { key: 'include_gate', label: 'Include gate', type: 'boolean' },
    {
      key: 'pipe_size',
      label: 'Pipe size',
      type: 'select',
      options: [
        { value: '100', label: '100mm' },
        { value: '200', label: '200mm' },
      ],
      showIf: { key: 'drain_type', in: ['underground_pipe', 'storm_pipe'] },
    },
    { key: 'drain_type', label: 'Drain type', type: 'text' },
  ],
};

describe('buildDetailsSchema - strict mode', () => {
  const schema = buildDetailsSchema(testSchema, { strict: true });

  it('rejects missing required fields', () => {
    const result = schema.safeParse({});
    expect(result.success).toBe(false);
  });

  it('accepts valid data with all required fields', () => {
    const result = schema.safeParse({
      area_sqft: 500,
      finish: 'basic',
      areas: ['kitchen'],
    });
    expect(result.success).toBe(true);
  });

  it('rejects number below min', () => {
    const result = schema.safeParse({
      area_sqft: 50,
      finish: 'basic',
      areas: ['kitchen'],
    });
    expect(result.success).toBe(false);
  });

  it('rejects invalid select option', () => {
    const result = schema.safeParse({
      area_sqft: 500,
      finish: 'invalid_option',
      areas: ['kitchen'],
    });
    expect(result.success).toBe(false);
  });

  it('rejects empty multiselect when required', () => {
    const result = schema.safeParse({
      area_sqft: 500,
      finish: 'basic',
      areas: [],
    });
    expect(result.success).toBe(false);
  });
});

describe('buildDetailsSchema - non-strict mode (draft)', () => {
  const schema = buildDetailsSchema(testSchema, { strict: false });

  it('accepts empty object', () => {
    const result = schema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('still type-checks provided values', () => {
    const result = schema.safeParse({
      finish: 'invalid_option',
    });
    expect(result.success).toBe(false);
  });

  it('accepts partial data', () => {
    const result = schema.safeParse({
      area_sqft: 300,
    });
    expect(result.success).toBe(true);
  });

  it('strips unknown keys', () => {
    const result = schema.safeParse({
      area_sqft: 300,
      unknown_key: 'hello',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).not.toHaveProperty('unknown_key');
    }
  });
});

describe('number coercion', () => {
  const schema = buildDetailsSchema(testSchema, { strict: false });

  it('coerces string number to number', () => {
    const result = schema.safeParse({ area_sqft: '500' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.area_sqft).toBe(500);
    }
  });

  it('treats empty string as undefined (optional)', () => {
    const result = schema.safeParse({ area_sqft: '' });
    expect(result.success).toBe(true);
  });
});

describe('boolean handling', () => {
  const schema = buildDetailsSchema(testSchema, { strict: false });

  it('defaults boolean to false', () => {
    const result = schema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('accepts true/false', () => {
    const result = schema.safeParse({ is_urgent: true });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.is_urgent).toBe(true);
    }
  });

  it('coerces string "true" to boolean true', () => {
    const result = schema.safeParse({ is_urgent: 'true' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.is_urgent).toBe(true);
    }
  });
});

describe('isFieldVisible', () => {
  const gateField: FormField = {
    key: 'gate_width_ft',
    label: 'Gate width',
    type: 'number',
    showIf: { key: 'include_gate', equals: true },
  };

  const pipeField: FormField = {
    key: 'pipe_size',
    label: 'Pipe size',
    type: 'select',
    showIf: { key: 'drain_type', in: ['underground_pipe', 'storm_pipe'] },
  };

  const noConditionField: FormField = {
    key: 'area_sqft',
    label: 'Area',
    type: 'number',
  };

  it('returns true when no showIf condition', () => {
    expect(isFieldVisible(noConditionField, {})).toBe(true);
  });

  it('shows field when equals condition matches', () => {
    expect(isFieldVisible(gateField, { include_gate: true })).toBe(true);
  });

  it('hides field when equals condition does not match', () => {
    expect(isFieldVisible(gateField, { include_gate: false })).toBe(false);
  });

  it('shows field when in condition matches', () => {
    expect(isFieldVisible(pipeField, { drain_type: 'underground_pipe' })).toBe(true);
  });

  it('hides field when in condition does not match', () => {
    expect(isFieldVisible(pipeField, { drain_type: 'open_nali' })).toBe(false);
  });

  it('handles string "true" matching boolean equals', () => {
    expect(isFieldVisible(gateField, { include_gate: 'true' })).toBe(true);
  });
});

describe('stripHiddenFields', () => {
  it('strips hidden fields from values', () => {
    const fields: FormField[] = [
      { key: 'include_gate', label: 'Include gate', type: 'boolean' },
      {
        key: 'gate_width_ft',
        label: 'Gate width',
        type: 'number',
        showIf: { key: 'include_gate', equals: true },
      },
      { key: 'area_sqft', label: 'Area', type: 'number' },
    ];

    const values = { include_gate: false, gate_width_ft: 10, area_sqft: 500 };
    const result = stripHiddenFields(fields, values);

    expect(result).toHaveProperty('include_gate');
    expect(result).not.toHaveProperty('gate_width_ft');
    expect(result).toHaveProperty('area_sqft');
  });
});
