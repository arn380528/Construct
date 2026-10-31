/**
 * Database types for Supabase.
 * 
 * TODO: Generate these from Supabase CLI using:
 *   npx supabase gen types typescript --project-id <ref> > src/types/database.ts
 * 
 * For now, these are manually defined to match the schema in 0001_schema.sql.
 */

export type UserRole = 'client' | 'contractor' | 'admin';
export type CredentialType = 'license' | 'id_proof' | 'insurance' | 'other';
export type ReviewStatus = 'pending' | 'approved' | 'rejected';
export type TenderStatus = 'draft' | 'published' | 'awarded' | 'in_progress' | 'completed' | 'cancelled';
export type BidStatus = 'submitted' | 'accepted' | 'rejected' | 'withdrawn';
export type AgreementStatus = 'draft' | 'pending_acceptance' | 'active' | 'cancelled';
export type MilestoneStatus = 'pending' | 'funded' | 'submitted' | 'approved' | 'rejected' | 'released';
export type WalletKind = 'user' | 'escrow';
export type LedgerEntryType = 'deposit' | 'escrow_hold' | 'release' | 'refund';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  company_name: string | null;
  city: string | null;
  bio: string | null;
  phone?: string | null;
  aadhar_number?: string | null;
  email?: string | null;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  icon: string | null;
  form_schema: Record<string, unknown>;
  is_active: boolean;
  sort_order: number;
}

export interface Tender {
  id: string;
  client_id: string;
  category_id: string;
  title: string;
  description: string | null;
  details: Record<string, unknown>;
  city: string | null;
  area: string | null;
  budget_min: number | null;
  budget_max: number | null;
  desired_start: string | null;
  photos: string[];
  status: TenderStatus;
  awarded_bid_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Bid {
  id: string;
  tender_id: string;
  contractor_id: string;
  price: number;
  timeline_days: number;
  note: string | null;
  proposed_milestones: Record<string, unknown>[];
  status: BidStatus;
  created_at: string;
}

export interface Wallet {
  id: string;
  user_id: string | null;
  kind: WalletKind;
  created_at: string;
}

export interface LedgerEntry {
  id: string;
  wallet_id: string;
  milestone_id: string | null;
  entry_type: LedgerEntryType;
  amount: number;
  group_id: string;
  note: string | null;
  created_at: string;
}
