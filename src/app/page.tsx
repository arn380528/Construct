import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { getDashboardForRole, type UserRole } from '@/lib/auth/roles';
import { cn } from '@/lib/utils';

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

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
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-muted/30">
      <div className="text-center space-y-6 max-w-2xl">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
          Construct
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground">
          India&apos;s marketplace for construction services. Connect with verified contractors,
          get AI-powered estimates, and manage projects end to end.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/signup" className={cn(buttonVariants({ size: 'lg' }))}>
            Sign up
          </Link>
          <Link href="/login" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}>
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}
