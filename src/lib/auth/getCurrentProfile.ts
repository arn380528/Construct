import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import type { UserRole } from './roles';

export interface CurrentProfile {
  user: {
    id: string;
    email: string | undefined;
  };
  profile: {
    id: string;
    role: UserRole;
    full_name: string;
    company_name: string | null;
    city: string | null;
    bio: string | null;
    is_verified: boolean;
    created_at: string;
    updated_at: string;
  };
}

/**
 * Server helper: returns { user, profile } for the current session.
 * Redirects to /login if not authenticated.
 * Uses getUser() (never getSession()) per ground rules.
 */
export async function getCurrentProfile(): Promise<CurrentProfile> {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect('/login');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (profileError || !profile) {
    // Profile should always exist (created by trigger), but handle edge case
    redirect('/login');
  }

  return {
    user: {
      id: user.id,
      email: user.email,
    },
    profile: profile as CurrentProfile['profile'],
  };
}
