import { z } from 'zod';
import type { FormSchema, FormField } from './schema-types';

interface BuildOptions {
  /** strict=true: visible required fields must be present (Review step / publish).
   *  strict=false: every field optional but still type-checked (draft saves). */
  strict: boolean;
}

/**
 * Builds a zod object schema from a FormSchema definition.
 * Unknown keys are stripped (`.passthrough()` is NOT used).
 * Compatible with Zod 4.x API.
 */
export function buildDetailsSchema(
  schema: FormSchema,
  options: BuildOptions = { strict: false }
): z.ZodObject<Record<string, z.ZodTypeAny>> {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of schema.fields) {
    let fieldSchema = buildFieldSchema(field);

    // In non-strict mode (draft saves), make everything optional
    if (!options.strict || !field.required) {
      fieldSchema = fieldSchema.optional();
    }

    shape[field.key] = fieldSchema;
  }

  return z.object(shape).strip();
}

function buildFieldSchema(field: FormField): z.ZodTypeAny {
  switch (field.type) {
    case 'number': {
      // Zod 4: use z.number().coerce() and z.transform for empty string handling
      let schema = z.number({ message: `${field.label} must be a number` }).coerce();
      if (field.min !== undefined) {
        schema = schema.min(field.min, `${field.label} must be at least ${field.min}`);
      }
      if (field.max !== undefined) {
        schema = schema.max(field.max, `${field.label} must be at most ${field.max}`);
      }
      // Allow empty string → undefined via preprocess
      return z.preprocess(
        (val) => (val === '' || val === undefined || val === null ? undefined : val),
        schema.optional()
      );
    }

    case 'text': {
      return z.string().trim().max(1000, `${field.label} must be at most 1000 characters`);
    }

    case 'textarea': {
      return z.string().trim().max(1000, `${field.label} must be at most 1000 characters`);
    }

    case 'select':
    case 'radio': {
      if (!field.options || field.options.length === 0) {
        return z.string();
      }
      const values = field.options.map((o) => o.value);
      // Zod 4: z.enum uses `error` or `message` param instead of `errorMap`
      return z.enum(values as [string, ...string[]], {
        message: `${field.label}: please select an option`,
      });
    }

    case 'multiselect': {
      if (!field.options || field.options.length === 0) {
        return z.array(z.string());
      }
      const values = field.options.map((o) => o.value);
      let schema = z.array(
        z.enum(values as [string, ...string[]], {
          message: `${field.label}: invalid option`,
        })
      );
      if (field.required) {
        schema = schema.min(1, `${field.label}: select at least one option`);
      }
      return schema;
    }

    case 'boolean': {
      return z.preprocess(
        (val) => {
          if (val === 'true' || val === true) return true;
          if (val === 'false' || val === false || val === undefined || val === null) return false;
          return val;
        },
        z.boolean().default(false)
      );
    }

    default:
      return z.unknown();
  }
}
