# Construct — Coder Conventions

## Project Context

**Construct** is a web marketplace for the Indian construction sector (prototype, free-tier services only).

Full product flow (Weeks 1–8):

1. **Client** logs in → picks a work category → fills work details → an AI chatbot (Gemini API) produces an itemized estimate → client publishes a **tender**.
2. **Contractor** logs in → sees published tenders on the home page → submits **bids**.
3. Client compares bids, selects one → both chat inside the app.
4. A work agreement + finance agreement is drafted (Gemini), and both parties accept it.
5. Payment is **escrow + milestone based** (simulated ledger, no real money): client funds a milestone, contractor submits proof, client approves, money is released to the contractor.
6. After completion both sides leave feedback.
7. **Admin** manually verifies contractor credentials (licence, ID, insurance) before a "Verified" badge appears.

**Work categories (India-specific):** house construction, renovation, nali/drainage, boundary wall, fabrication (gates, grills, sheds), plumbing, electrical, flooring/tiling, painting, waterproofing, false ceiling/POP, carpentry.

**Constraints:** web only, English only, free tiers only, escrow is a simulated ledger.

## Ground Rules

1. **TypeScript strict mode.** No `any` unless commented why.
2. **Secrets:** `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` must never reach client code or be prefixed `NEXT_PUBLIC_`. Never commit `.env.local`.
3. **Authorization is enforced by RLS in the database**, not only by UI hiding. UI guards are for UX.
4. On the server always use `supabase.auth.getUser()` to identify the user, never `getSession()`.
5. Use the **App Router**, server components by default, client components only when needed (forms, interactivity).
6. Keep UI clean and simple: Tailwind + shadcn/ui, responsive, no custom design system.
7. **Escrow/Ledger Rules:** All wallet and ledger writes MUST go through the five defined `SECURITY DEFINER` Postgres functions: `add_funds`, `fund_milestone`, `submit_milestone_proof`, `approve_milestone`, `reject_milestone`. No direct inserts are allowed.

## Project Structure

```
construct/
├─ CLAUDE.md                      # this file
├─ README.md
├─ .env.example
├─ supabase/
│  ├─ migrations/
│  │  ├─ 0001_schema.sql
│  │  ├─ 0002_functions_triggers.sql
│  │  ├─ 0003_rls.sql
│  │  ├─ 0004_category_forms.sql  # Form schemas (stable keys, unit suffixes)
│  │  └─ 0005_storage_tender_photos.sql
│  └─ seed.sql                    # categories
├─ scripts/
│  └─ rls-check.ts
└─ src/
   ├─ middleware.ts               # session refresh + route protection
   ├─ app/
   │  ├─ page.tsx                 # landing
   │  ├─ (auth)/login/page.tsx
   │  ├─ (auth)/signup/page.tsx
   │  ├─ client/layout.tsx + page.tsx
   │  ├─ client/tenders/...       # Week 2 My Tenders & Wizard
   │  ├─ contractor/layout.tsx + page.tsx
   │  └─ admin/layout.tsx + page.tsx
   ├─ components/
   │  ├─ ui/                      # shadcn
   │  ├─ auth/{LoginForm,SignupForm,LogoutButton}.tsx
   │  ├─ layout/{DashboardShell,Sidebar,Topbar}.tsx
   │  └─ tender/...               # Week 2 forms and cards
   ├─ lib/
   │  ├─ supabase/{client.ts,server.ts,middleware.ts}
   │  ├─ auth/{getCurrentProfile.ts,roles.ts}
   │  └─ utils.ts
   └─ types/database.ts
```

## Commands

```bash
npm run dev        # Start development server
npm run build      # Production build
npm run lint       # Lint
npx tsx scripts/rls-check.ts  # Run RLS checks (requires .env.local)
```

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
