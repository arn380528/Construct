# Pre-Public Release Security & Database Access Guide

This guide outlines all the necessary steps to secure the repository before making it public for your resume, as well as instructions for accessing your Supabase PostgreSQL database directly from your terminal.

---

## 1. Key Format Status: Legacy JWT vs New API Keys

**Status:** **You are already using the NEW Supabase API Key format.**

- **Legacy format:** Keys were long JSON Web Tokens starting with `eyJhbGciOiJIUzI1Ni...` signed by a single JWT Secret.
- **Your current format:** Your keys in `.env.local` start with:
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...`
  - `SUPABASE_SERVICE_ROLE_KEY=sb_secret_...`

### What This Means for Key Rotation:
In the new Supabase key system, you do **not** have to wipe out all active user sessions by resetting a master JWT secret. Instead:
- Keys can be rolled or revoked individually in the **Supabase Dashboard** under **Project Settings > API Keys**.
- Supabase allows you to "Roll" a secret key, optionally providing a transition period so existing services don't immediately crash before you update Vercel.

---

## 2. Responsibilities Matrix

| Step | Action | Performed By | Description |
| :--- | :--- | :---: | :--- |
| **Step 1** | Rotate Supabase API Keys | 👤 **You (User)** | Performed in Supabase Web Dashboard |
| **Step 2** | Revoke Leaked Gemini API Key | 👤 **You (User)** | Performed in Google AI Studio |
| **Step 3** | Update Vercel Environment Variables | 👤 **You (User)** | Performed in Vercel Dashboard |
| **Step 4** | Update Local `.env.local` | 👤 **You** or 🤖 **Assistant** | Replace old keys on your computer |
| **Step 5** | Purge Git History of Leaked Secrets | 🤖 **Assistant** (or You) | Rebase commit `c34a95a` to eliminate credentials |
| **Step 6** | Sanitize `README.md` Reference ID | 🤖 **Assistant** (or You) | Replace live reference ID with placeholder |
| **Step 7** | Run Verification Leak Scanners | 🤖 **Assistant** | Automated scan across all commits and files |
| **Step 8** | Force Push & Toggle Public | 👤 **You (User)** | Push clean history and change GitHub visibility |
| **DB Access**| Terminal PostgreSQL Connection | 👤 **You & Assistant** | Connect to database via `psql` or CLI runner |

---

## 3. Detailed Step-by-Step Remediation Plan

### Step 1: Rotate Supabase Keys [👤 Done by You]
1. Open [Supabase Dashboard](https://supabase.com/dashboard) and select your project.
2. Navigate to **Project Settings** (gear icon at bottom-left) → **API** (or **API Keys**).
3. Under the **API Keys** section:
   - Locate your **Secret / Service Role key** (`sb_secret_...`).
   - Click the **Roll key** (or **Generate new key / Revoke**) button.
   - If prompted, you can choose an immediate expiration or a 24-hour grace period.
   - Copy the new **Secret Key** (`sb_secret_...`).
   - If you also rolled the **Publishable / Anon key**, copy the new **Publishable Key** (`sb_publishable_...`).

---

### Step 2: Revoke Leaked Gemini Key [👤 Done by You]
1. Open [Google AI Studio — API Keys](https://aistudio.google.com/app/apikey).
2. Look for the previously leaked key (starts with `AQ...`).
3. Click the trash / delete icon to **Revoke/Delete** it.
4. Create a fresh Gemini API key and copy it.

---

### Step 3: Update Production Environment on Vercel [👤 Done by You]
1. Open [Vercel Dashboard](https://vercel.com) and click on your **Construct** project.
2. Go to **Settings** → **Environment Variables**.
3. Update the values for:
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → *(New publishable key)*
   - `SUPABASE_SERVICE_ROLE_KEY` → *(New secret key)*
   - `GEMINI_API_KEY` → *(New Gemini API key)*
4. Go to the **Deployments** tab, click on the latest production deployment, and select **Redeploy** to ensure the live app picks up the new credentials.

---

### Step 4: Update Local Configuration [👤 You or 🤖 Assistant]
Update your local `.env.local` (and `construct-mobile/.env` if testing mobile) with the new keys.
*(You can edit this file yourself or share the keys with the assistant to update them automatically).*

---

### Step 5: Scrub Git Commit History [🤖 Performed by Assistant]
Even though keys are updated in Vercel, past Git history still contains the old keys in commit `c34a95a` and `ef36964`. 

The assistant (or you) can run an interactive rebase to sanitize commit `c34a95a`:

```powershell
# 1. Create a backup branch
git branch backup-main

# 2. Rebase from root commit
git rebase -i --root
```

In the rebase todo list:
1. Change `pick c34a95a foundation` to `edit c34a95a foundation`.
2. When Git pauses at `c34a95a`, ensure `.env.example` has placeholder values.
3. Run:
   ```powershell
   git add .env.example
   git commit --amend --no-edit
   git rebase --continue
   ```
4. If commit `ef36964` has an empty diff or trivial conflict, resolve it with:
   ```powershell
   git rebase --skip
   ```

---

### Step 6: Sanitize `README.md` [🤖 Performed by Assistant]
Ensure your actual Supabase reference ID is replaced with a generic placeholder (like `your-project-ref-id`) in setup documentation so your production endpoint is not broadcast.

---

### Step 7: Automated Verification [🤖 Performed by Assistant]
Run the automated secret scanner script across all 15 commits and all files to verify zero secret matches:
```powershell
git log --all -p -S "sb_secret"
git log --all -p -S "your-gemini-key-prefix"
```
Both commands must return completely empty output.

---

### Step 8: Push to GitHub & Make Public [👤 Done by You]
1. Push the rewritten clean history to GitHub:
   ```powershell
   git push origin main --force
   ```
2. Open your repository on GitHub: `https://github.com/arn380528/Construct`
3. Go to **Settings** → Scroll to **Danger Zone** at the bottom.
4. Click **Change repository visibility** → Select **Make public** → Confirm.

---

## 4. Terminal Database Access Guide

You can connect directly to your Supabase PostgreSQL database from your Windows terminal.

### Step 4.1: Retrieve Your Database Connection String [👤 Done by You]
1. In your [Supabase Dashboard](https://supabase.com/dashboard), select your project.
2. Click the **Connect** button at the top header (or go to **Project Settings → Database → Connection String**).
3. Select **URI** and choose **Session Pooler** (recommended for terminal clients):
   ```
   postgresql://postgres.<your-project-ref>:[YOUR-PASSWORD]@aws-0-[region].pooler.supabase.com:5432/postgres
   ```
   *(Replace `[YOUR-PASSWORD]` with the database password you created when setting up the Supabase project).*

> [!IMPORTANT]
> **Use the Connection Pooler on port 5432 or 6543:**  
> Direct connections to `db.<your-project-ref>.supabase.co:5432` require IPv6. Many residential ISPs in India and elsewhere run on IPv4 only. The Supabase connection pooler (`*.pooler.supabase.com`) supports standard IPv4 and will not give connection timeouts.

---

### Step 4.2: Option A — Connecting via `psql` (Recommended)

1. **Install `psql` on Windows (if not already installed):**
   Open PowerShell as Administrator and run:
   ```powershell
   winget install PostgreSQL.PostgreSQL
   ```
   *Or install using Chocolatey:* `choco install postgresql`  
   *(Close and reopen PowerShell so `psql` is available in your PATH).*

2. **Connect to Supabase:**
   ```powershell
   psql "postgresql://postgres.<your-project-ref>:[YOUR-PASSWORD]@aws-0-[region].pooler.supabase.com:5432/postgres"
   ```

3. **Useful `psql` Commands:**
   - `\dt` — List all tables
   - `\d table_name` — Describe table schema and columns
   - `SELECT id, full_name, role, city FROM profiles;` — Query profiles
   - `SELECT id, title, status, budget_min, budget_max FROM tenders;` — View tenders
   - `\q` — Exit `psql`

---

### Step 4.3: Option B — Connecting via Supabase CLI

If you prefer using the Supabase CLI:

1. Log in to your Supabase account:
   ```powershell
   npx supabase login
   ```
2. Link your local project:
   ```powershell
   npx supabase link --project-ref <your-project-ref>
   ```
   *(Enter your database password when prompted).*
3. Open an interactive database shell or execute queries:
   ```powershell
   # Open interactive psql session through CLI
   npx supabase db remote commit
   ```

---

### Step 4.4: Option C — Zero-Install VS Code Database Client (GUI + SQL Terminal)

If you use VS Code / Cursor:
1. In the Extensions Marketplace, install **Database Client** (by `cweijan`) or **PostgreSQL** (by `Chris Kolkman`).
2. Click **Add Connection** → choose **PostgreSQL**.
3. Paste the connection string from Step 4.1.
4. You now have an integrated SQL editor, table viewer, and query console directly inside your editor window.

---

## 5. Summary Checklist Before Going Public

- [ ] Supabase keys rotated in dashboard.
- [ ] Old Gemini API key revoked in Google AI Studio.
- [ ] Vercel environment variables updated and production redeployed.
- [ ] Git commit history rewritten to eliminate commit diff leaks.
- [ ] Live project reference ID removed from `README.md`.
- [ ] Local secret scanner returns 0 matches across full Git history.
- [ ] Clean history force-pushed to GitHub.
- [ ] GitHub repository visibility set to Public.

