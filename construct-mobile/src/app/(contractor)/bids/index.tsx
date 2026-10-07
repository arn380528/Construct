import { View, Text, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../../lib/supabase/client';
import { Link } from 'expo-router';

export default function MyBids() {
  const queryClient = useQueryClient();
  const { data: bids, isLoading } = useQuery({
    queryKey: ['my_bids'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('bids')
        .select('*, tender:tenders(id, title, status, categories(name))')
        .eq('contractor_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    }
  });

  return (
    <View className="flex-1 bg-background p-4">
      <Text className="text-2xl font-bold text-foreground mb-4">My Bids</Text>

      {isLoading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" />
        </View>
      ) : bids?.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Text className="text-muted-foreground">You haven't submitted any bids yet.</Text>
        </View>
      ) : (
        <FlatList
          data={bids}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          refreshing={isLoading}
          onRefresh={() => {
            queryClient.invalidateQueries({ queryKey: ['my_bids'] });
          }}
          renderItem={({ item }) => {
            const tender = item.tender as any;
            return (
              <Link href={`/(contractor)/tenders/${tender?.id}`} asChild>
                <TouchableOpacity className="bg-card border border-border p-4 rounded-xl mb-3 shadow-sm">
                  <View className="flex-row justify-between items-start mb-2">
                    <Text className="text-xs font-medium bg-muted text-muted-foreground px-2 py-1 rounded-md">
                      {tender?.categories?.name || 'Unknown Category'}
                    </Text>
                    <View className={`px-2 py-1 rounded-md ${item.status === 'awarded' ? 'bg-primary' : 'bg-secondary'}`}>
                      <Text className={`text-xs font-medium uppercase ${item.status === 'awarded' ? 'text-primary-foreground' : 'text-secondary-foreground'}`}>
                        {item.status}
                      </Text>
                    </View>
                  </View>

                  <Text className="text-lg font-semibold text-card-foreground mb-1">
                    {tender?.title || 'Untitled'}
                  </Text>
                  
                  <Text className="text-foreground font-medium mt-2">
                    Your Bid: ₹{item.amount.toLocaleString()}
                  </Text>
                  <Text className="text-muted-foreground text-xs mt-1">
                    Tender Status: {tender?.status}
                  </Text>
                </TouchableOpacity>
              </Link>
            );
          }}
        />
      )}
    </View>
  );
}
