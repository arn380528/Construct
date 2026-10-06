import { useQuery } from '@tanstack/react-query';
import { supabase } from '../supabase/client';
import { Session } from '@supabase/supabase-js';

export function useSession() {
  return useQuery({
    queryKey: ['session'],
    queryFn: async (): Promise<Session | null> => {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) throw error;
      return session;
    },
  });
}
