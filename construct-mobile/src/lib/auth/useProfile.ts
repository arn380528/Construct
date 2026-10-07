import { useQuery } from '@tanstack/react-query';
import { supabase } from '../supabase/client';
import { useSession } from './useSession';

export function useProfile() {
  const { data: session } = useSession();

  const query = useQuery({
    queryKey: ['profile', session?.user.id],
    queryFn: async () => {
      if (!session?.user.id) return null;
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();
        
      if (error) throw error;
      return data;
    },
    enabled: !!session?.user.id,
  });

  return {
    ...query,
    profile: query.data,
  };
}
