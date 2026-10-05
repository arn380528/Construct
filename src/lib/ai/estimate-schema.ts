/**
 * Zod schema for Gemini estimate response + JSON Schema for the Gemini API.
 */
import { z } from 'zod';
import { Type } from '@google/genai';

// ---- Zod schema for server-side validation ----

export const GeminiLineItemSchema = z.object({
  rate_table_id: z.string(),
  quantity: z.number().positive(),
  rationale: z.string().max(200),
});

export const GeminiMilestoneSchema = z.object({
  title: z.string().max(80),
  percentage: z.number().positive().max(100),
});

export const GeminiEstimateResponseSchema = z.object({
  status: z.enum(['need_more_info', 'ready']),
  questions: z.array(z.string().max(300)).max(3).default([]),
  line_items: z.array(GeminiLineItemSchema).max(40).default([]),
  assumptions: z.array(z.string().max(300)).max(15).default([]),
  milestones: z.array(GeminiMilestoneSchema).max(8).default([]),
  duration_days_min: z.number().int().positive().optional(),
  duration_days_max: z.number().int().positive().optional(),
});

export type GeminiEstimateResponse = z.infer<typeof GeminiEstimateResponseSchema>;
export type GeminiLineItem = z.infer<typeof GeminiLineItemSchema>;
export type GeminiMilestone = z.infer<typeof GeminiMilestoneSchema>;

// ---- Gemini response schema object (for structured output) ----

export const geminiResponseSchemaObject = {
  type: Type.OBJECT,
  properties: {
    status: {
      type: Type.STRING,
      enum: ['need_more_info', 'ready'],
      description: 'Whether you have enough information to produce an estimate or need to ask questions.',
    },
    questions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Up to 3 short clarifying questions. Only when status is need_more_info.',
    },
    line_items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          rate_table_id: {
            type: Type.STRING,
            description: 'UUID of the rate_table row to use. MUST be one of the provided IDs.',
          },
          quantity: {
            type: Type.NUMBER,
            description: 'Positive quantity derived from client answers (e.g. sq ft, running metres, points).',
          },
          rationale: {
            type: Type.STRING,
            description: 'Brief explanation of how the quantity was derived from the client answers.',
          },
        },
        required: ['rate_table_id', 'quantity', 'rationale'],
      },
      description: 'Line items referencing rate_table rows with quantities.',
    },
    assumptions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Key assumptions made in the estimate.',
    },
    milestones: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Milestone name (e.g. Foundation, Superstructure).' },
          percentage: { type: Type.NUMBER, description: 'Percentage of total cost (all must sum to 100).' },
        },
        required: ['title', 'percentage'],
      },
      description: 'Suggested milestone breakdown. Percentages MUST sum to exactly 100.',
    },
    duration_days_min: {
      type: Type.NUMBER,
      description: 'Estimated minimum duration in days.',
    },
    duration_days_max: {
      type: Type.NUMBER,
      description: 'Estimated maximum duration in days.',
    },
  },
  required: ['status', 'questions', 'line_items', 'assumptions', 'milestones'],
};
