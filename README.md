# Construct

India's marketplace for construction services. Connect with verified contractors, get AI-powered estimates, and manage projects end to end.

---

## 🚀 How to Run the Project (Step-by-Step Guide for Beginners)

If you're not technical, don't worry! Follow these steps carefully to get the app running on your computer.

### Step 1: Install Required Software
Before starting, ensure you have the following installed on your computer:
1. **Node.js**: Download and install the LTS version from [nodejs.org](https://nodejs.org/). This runs the app.
2. **Git**: Download and install from [git-scm.com](https://git-scm.com/). This allows you to download the code.
3. **VS Code** (Optional but recommended): A code editor to easily modify files. Download from [code.visualstudio.com](https://code.visualstudio.com/).

### Step 2: Set up Supabase (Database & Authentication)
Supabase is the database that stores all our data.
1. Go to [Supabase](https://supabase.com/) and create a free account.
2. Click **New Project** and create a project. Choose a region near you, and **remember the database password you set**.
3. Once the project is ready, go to **Project Settings** (the gear icon on the left bottom).
4. Click on **API** in the sidebar. You will need three things from here later:
   - **Project URL**
   - **Project API Keys -> anon / public key**
   - **Project API Keys -> service_role key** (Scroll down to find this, you might need to click "Reveal" to copy it).
5. Also, go to the **General** settings and copy your **Reference ID** (a string of random letters like `your-project-ref-id`).

### Step 3: Set up Gemini AI (For AI Estimates)
1. Go to [Google AI Studio](https://aistudio.google.com/).
2. Sign in with Google and click on **Get API Key**.
3. Create a new API key and copy it.

### Step 4: Download the Project
1. Open your computer's terminal (Command Prompt or PowerShell on Windows, Terminal on Mac).
2. Run the following commands one by one (press Enter after each):
   ```bash
   git clone https://github.com/arn380528/Construct.git
   cd Construct
   npm install
   ```
   *(This downloads the code and installs all required dependencies. It might take a minute or two).*

### Step 5: Configure Environment Variables
The app needs your specific Supabase and Gemini keys to work.
1. In the `Construct` folder, you will find a file named `.env.example`.
2. Copy this file and rename the copy to `.env.local`. (You can do this by running `cp .env.example .env.local` in the terminal, or just copy-pasting it in your file explorer).
3. Open `.env.local` in a text editor (like VS Code or Notepad) and fill in the exact values you copied earlier:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   GEMINI_API_KEY=your_gemini_api_key
   ```
   Save the file.

### Step 6: Set up the Database
Now we need to create the tables in your Supabase database.
1. In your terminal, inside the `Construct` folder, run:
   ```bash
   npx supabase login
   ```
   Follow the link it gives you in your browser to generate an access token and paste it back into the terminal.
2. Link your project to your local code using the Reference ID you copied in Step 2:
   ```bash
   npx supabase link --project-ref your_reference_id
   ```
   *(It will ask for your database password that you created in Step 2).*
3. Push the database structure to Supabase:
   ```bash
   npx supabase db push
   ```
   *(This creates all the tables and security rules automatically).*

### Step 7: Add Demo Data (Seed)
To populate the app with dummy clients, contractors, and tenders so you can test it easily:
1. Run the seed script in your terminal:
   ```bash
   npx tsx scripts/seed-demo.ts
   ```
   *(This will create users, set up projects, and add demo data).*

### Step 8: Start the App!
1. Finally, start the development server:
   ```bash
   npm run dev
   ```
2. Open your web browser and go to: **[http://localhost:3000](http://localhost:3000)**

---

## 🔑 Demo Logins
If you ran the seed script in Step 7, you can log in using these accounts to test the app.
**Password for all accounts:** `DemoPassword123!`

**Clients (Post projects and hire):**
- `demo-client1@example.com`
- `demo-client2@example.com`

**Contractors (Bid on projects and upload proof):**
- `demo-contractor1@example.com`
- `demo-contractor2@example.com`
- `demo-contractor3@example.com`

**Admin (Resolve disputes & verify contractors):**
To access the admin panel, create a normal user account by signing up on the website, and then run this command in the **Supabase SQL Editor** on the Supabase website:
```sql
UPDATE public.profiles SET role = 'admin' WHERE email = 'your-email@example.com';
```
Then log back into the app.

---

## 🛠 Tech Stack
| Concern | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| Styling / UI | Tailwind CSS + shadcn/ui, lucide-react icons, sonner toasts |
| Forms | react-hook-form + zod + @hookform/resolvers |
| Backend | Supabase (Auth, Postgres, RLS) via @supabase/supabase-js + @supabase/ssr |
| Hosting | Vercel |

> **Note on Payments:** The platform uses a *simulated* ledger system for escrow and milestone payments. No real money or payment gateways are integrated. All money movement is tracked via double-entry bookkeeping in the database.
