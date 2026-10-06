import { z } from 'zod';

export const AgreementDraftSchema = z.object({
  work_terms: z.string().min(50).max(6000),
  finance_terms: z.string().min(50).max(4000),
  total_amount: z.number().positive(),
});

export type AgreementDraft = z.infer<typeof AgreementDraftSchema>;
