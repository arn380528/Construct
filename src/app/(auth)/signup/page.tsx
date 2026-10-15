import { SignupForm } from '@/components/auth/SignupForm';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import Link from 'next/link';

export const metadata = {
  title: 'Sign up',
};

export default function SignupPage() {
  return (
    <div className="min-h-screen flex flex-col bg-muted/20">
      {/* Header bar */}
      <header className="flex h-16 items-center justify-between px-6 border-b border-border bg-background/80 backdrop-blur-sm">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-lg text-foreground tracking-tight">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-black text-sm">
            C
          </div>
          <span>Construct</span>
        </Link>
        <ThemeToggle />
      </header>

      {/* Main Form Box */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <SignupForm />
        </div>
      </main>
    </div>
  );
}
