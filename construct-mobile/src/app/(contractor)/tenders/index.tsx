import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../../lib/supabase/client';
import { TenderCard } from '../../../components/tender/TenderCard';

export default function ContractorFeed() {
  const queryClient = useQueryClient();
  const { data: tenders, isLoading } = useQuery({
    queryKey: ['contractor_feed'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tenders')
        .select('*, categories(name)')
        .eq('status', 'open')
        .order('published_at', { ascending: false });
      if (error) throw error;
      return data;
    }
  });

  return (
    <View className="flex-1 bg-background p-4">
      <Text className="text-2xl font-bold text-foreground mb-4">Tender Feed</Text>

      {isLoading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" />
        </View>
      ) : tenders?.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Text className="text-muted-foreground">No open tenders found.</Text>
        </View>
      ) : (
        <FlatList
          data={tenders}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          refreshing={isLoading}
          onRefresh={() => {
            queryClient.invalidateQueries({ queryKey: ['contractor_feed'] });
          }}
          renderItem={({ item }) => (
            <TenderCard
              id={item.id}
              title={item.title}
              categoryName={(item.categories as any)?.name || 'Unknown'}
              city={item.city}
              status={item.status}
              budgetMin={item.budget_min}
              budgetMax={item.budget_max}
              photoCount={item.photos?.length || 0}
              createdAt={item.created_at}
              updatedAt={item.updated_at}
            />
          )}
        />
      )}
    </View>
  );
}
