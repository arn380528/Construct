# Construct

India's marketplace for construction services. Connect with verified contractors, get AI-powered estimates, and manage projects end to end.

## Stack

| Concern | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| Styling / UI | Tailwind CSS + shadcn/ui, lucide-react icons, sonner toasts |
| Forms | react-hook-form + zod + @hookform/resolvers |
| Backend | Supabase (Auth, Postgres, RLS) via @supabase/supabase-js + @supabase/ssr |
| Hosting | Vercel |

> **Note on Payments:** The platform uses a *simulated* ledger system for escrow and milestone payments. No real money or payment gateways are integrated. All money movement is tracked via double-entry bookkeeping in the database.

## Local Setup

1. Clone the repo:
   ```bash
   git clone https://github.com/arn380528/Construct.git
   cd Construct
   npm install
   ```

2. Create `.env.local` from the template:
   ```bash
   cp .env.example .env.local
   ```
   Fill in the values from your Supabase project settings:
   - `NEXT_PUBLIC_SUPABASE_URL` — Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — anon/public key
   - `SUPABASE_SERVICE_ROLE_KEY` — service role key (server-only)
   - `NEXT_PUBLIC_SITE_URL` — `http://localhost:3000`

3. Run the development server:
   ```bash
   npm run dev
   ```

## Database Migrations

Run these SQL files **in order** in the Supabase SQL Editor (or use `supabase db push` if CLI is set up):

1. `supabase/migrations/0001_schema.sql` — Tables, enums, indexes
2. `supabase/migrations/0002_functions_triggers.sql` — Functions and triggers
3. `supabase/migrations/0003_rls.sql` — Row Level Security policies
4. `supabase/migrations/0004_category_forms.sql` — Form schemas for the 12 categories (Week 2)
5. `supabase/migrations/0005_storage_tender_photos.sql` — Storage bucket and policies for tender photos (Week 2)
6. `supabase/migrations/0006_to_0010_...sql` — Various bidding and agreement schemas
7. `supabase/migrations/0011_milestone_proofs_bucket.sql` — Bucket for contractor photo proofs
8. `supabase/migrations/0012_escrow_functions.sql` — Security definer functions for the simulated ledger

Then run the seed:
```
supabase/seed.sql
```

## Creating an Admin

1. Sign up normally as a client at `/signup`.
2. In the Supabase SQL Editor, run:
   ```sql
   UPDATE public.profiles SET role = 'admin'
   WHERE id = (SELECT id FROM auth.users WHERE email = 'YOUR_ADMIN_EMAIL');
   ```
   (This works because SQL Editor sessions have no `auth.uid()`, which the guard trigger trusts.)

## RLS Check Script

Tests all Row Level Security policies:

```bash
npx tsx scripts/rls-check.ts
```

Requires `.env.local` with `SUPABASE_SERVICE_ROLE_KEY`.

## Environment Variables

See `.env.example` for all required variables.

**Never commit `.env.local`** — it contains secrets.
