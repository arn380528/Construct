import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import type { UserRole } from './roles';
import { parseClientDetails, type ClientDetails } from './profile-utils';

export interface CurrentProfile {
  user: {
    id: string;
    email: string | undefined;
    phone?: string | undefined;
    user_metadata?: Record<string, any>;
  };
  profile: {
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
    details?: ClientDetails;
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

  const details = parseClientDetails(profile, user);

  return {
    user: {
      id: user.id,
      email: user.email,
      phone: user.phone,
      user_metadata: user.user_metadata,
    },
    profile: {
      ...profile,
      details,
    } as CurrentProfile['profile'],
  };
}
