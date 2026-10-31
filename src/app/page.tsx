import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { getDashboardForRole, type UserRole } from '@/lib/auth/roles';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { LogoutButton } from '@/components/auth/LogoutButton';
import {
  FileText,
  Calculator,
  ShieldCheck,
  ArrowRight,
  HardHat,
  Home,
  Hammer,
  Waves,
  Zap,
  Droplets,
  PaintRoller,
  Ruler,
} from 'lucide-react';

export const metadata = {
  title: "Construct — India's Construction Marketplace",
  description:
    'Connect with verified contractors, get AI-powered estimates, and manage construction projects end-to-end with milestone escrow protection.',
  openGraph: {
    title: "Construct — India's Construction Marketplace",
    description:
      'Connect with verified contractors, get AI-powered estimates, and manage construction projects end-to-end with milestone escrow protection.',
    type: 'website',
  },
};

const CATEGORIES = [
  { name: 'House Construction', icon: Home },
  { name: 'Renovation & Remodel', icon: Hammer },
  { name: 'Drainage & Nali', icon: Waves },
  { name: 'Boundary Wall & Fencing', icon: HardHat },
  { name: 'Gates & Steel Fabrication', icon: HardHat },
  { name: 'Plumbing & Sanitation', icon: Droplets },
  { name: 'Electrical & Wiring', icon: Zap },
  { name: 'Flooring & Tiling', icon: Ruler },
  { name: 'Interior & Exterior Painting', icon: PaintRoller },
  { name: 'Roof Waterproofing', icon: Droplets },
  { name: 'False Ceiling & POP', icon: Ruler },
  { name: 'Woodwork & Carpentry', icon: Hammer },
];

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let userRole: UserRole | null = null;
  // If already signed in, redirect to role dashboard
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role) {
      redirect(getDashboardForRole(profile.role as UserRole));
    }
    userRole = (profile?.role as UserRole) || null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-bold text-lg text-foreground tracking-tight">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-black text-sm">
              C
            </div>
            <span>Construct</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {user ? (
              <>
                <Link
                  href={userRole ? getDashboardForRole(userRole) : '/client'}
                  className={cn(buttonVariants({ size: 'sm', className: 'h-9 px-3 text-xs' }))}
                >
                  Dashboard
                </Link>
                <LogoutButton
                  variant="ghost"
                  size="sm"
                  className="h-9 px-3 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                />
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className={cn(buttonVariants({ variant: 'ghost', size: 'sm', className: 'h-9 px-3 text-xs' }))}
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className={cn(buttonVariants({ size: 'sm', className: 'h-9 px-4 text-xs' }))}
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="py-16 md:py-24 border-b border-border bg-muted/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-3xl space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground shadow-xs">
                <span className="flex h-2 w-2 rounded-full bg-accent" />
                <span>Modern construction procurement for India</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground leading-[1.15]">
                The reliable marketplace for Indian construction projects.
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl">
                Connect with verified contractors, generate itemized AI cost estimates, and protect your capital with milestone escrow payments.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  href="/signup"
                  className={cn(buttonVariants({ size: 'lg', className: 'gap-2 justify-center h-11 px-6' }))}
                >
                  Post a Tender <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/signup"
                  className={cn(
                    buttonVariants({
                      variant: 'outline',
                      size: 'lg',
                      className: 'justify-center h-11 px-6',
                    })
                  )}
                >
                  Join as a Contractor
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-16 border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent mb-1">Workflow</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                How Construct works
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-3 p-6 rounded-xl border border-border bg-card">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-sm">
                  1
                </div>
                <h3 className="text-base font-semibold text-foreground">Post a job</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Select your work category, specify project dimensions and site location, and upload site photos in minutes.
                </p>
              </div>

              <div className="space-y-3 p-6 rounded-xl border border-border bg-card">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-sm">
                  2
                </div>
                <h3 className="text-base font-semibold text-foreground">Get an AI estimate & bids</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Receive an indicative material and labor rate breakdown, then compare competitive bids from verified contractors.
                </p>
              </div>

              <div className="space-y-3 p-6 rounded-xl border border-border bg-card">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-sm">
                  3
                </div>
                <h3 className="text-base font-semibold text-foreground">Pay by milestone</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Lock payments into simulated milestone escrow. Release funds only after photographic work proof is reviewed and approved.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Core Value Points */}
        <section className="py-16 border-b border-border bg-muted/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent mb-1">Protection & Quality</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Engineered for trust
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-card border border-border text-foreground">
                  <Calculator className="h-5 w-5 text-accent" />
                </div>
                <h3 className="text-base font-semibold text-foreground">AI Regional Cost Engine</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Trained on current material rates and labor costs across Indian states, providing realistic budget baselines before contract award.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-card border border-border text-foreground">
                  <ShieldCheck className="h-5 w-5 text-accent" />
                </div>
                <h3 className="text-base font-semibold text-foreground">Verified Contractors</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Identity documents, trade contractor licences, and liability insurance are verified by administrative review before awarding.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-card border border-border text-foreground">
                  <FileText className="h-5 w-5 text-accent" />
                </div>
                <h3 className="text-base font-semibold text-foreground">Milestone Escrow Protection</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  No advance payments lost to contractor abandonment. Milestone ledger ensures payments align with on-site progress.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Supported Trade Categories */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent mb-1">Categories</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Supported work categories
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <div
                    key={cat.name}
                    className="flex items-center gap-3 p-3.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground hover:border-accent/40 transition-colors"
                  >
                    <Icon className="h-4 w-4 text-accent shrink-0" />
                    <span className="truncate">{cat.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card text-muted-foreground py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-primary text-primary-foreground font-black text-xs">
              C
            </div>
            <span className="font-semibold text-foreground">Construct</span>
            <span>&copy; {new Date().getFullYear()} Construct. Built for Indian construction professionals.</span>
          </div>

          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-foreground transition-colors">
              Log in
            </Link>
            <Link href="/signup" className="hover:text-foreground transition-colors">
              Sign up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
