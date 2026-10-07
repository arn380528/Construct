import { useState } from 'react';
import { View, Text, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../../lib/supabase/client';
import { TenderCard } from '../../../components/tender/TenderCard';
import { Link } from 'expo-router';
import { Plus } from 'lucide-react-native';

const STATUS_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Draft', value: 'draft' },
  { label: 'Published', value: 'open' },
  { label: 'Awarded', value: 'awarded' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Completed', value: 'completed' },
];

export default function MyTenders() {
  const [status, setStatus] = useState('all');
  const queryClient = useQueryClient();

  const { data: tenders, isLoading } = useQuery({
    queryKey: ['tenders', status],
    queryFn: async () => {
      let query = supabase
        .from('tenders')
        .select('*, categories(name)')
        .order('updated_at', { ascending: false });

      if (status !== 'all') {
        query = query.eq('status', status);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    }
  });

  return (
    <View className="flex-1 bg-background p-4">
      <View className="flex-row justify-between items-center mb-4">
        <Text className="text-2xl font-bold text-foreground">My Tenders</Text>
        <Link href="/(client)/tenders/new" asChild>
          <TouchableOpacity className="bg-primary flex-row items-center p-2 rounded-md">
            <Plus size={16} color="#fff" />
            <Text className="text-primary-foreground font-medium ml-1">New</Text>
          </TouchableOpacity>
        </Link>
      </View>

      <View className="mb-4">
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={STATUS_FILTERS}
          keyExtractor={(item) => item.value}
          renderItem={({ item }) => (
            <TouchableOpacity
              className={`mr-2 px-3 py-1.5 rounded-full ${status === item.value ? 'bg-primary' : 'bg-muted'}`}
              onPress={() => setStatus(item.value)}
            >
              <Text className={`text-sm ${status === item.value ? 'text-primary-foreground font-medium' : 'text-muted-foreground'}`}>
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {isLoading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" />
        </View>
      ) : tenders?.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Text className="text-muted-foreground mb-4">No tenders found.</Text>
          <Link href="/(client)/tenders/new" asChild>
            <TouchableOpacity className="border border-input p-3 rounded-md">
              <Text className="text-foreground font-medium">Create your first tender</Text>
            </TouchableOpacity>
          </Link>
        </View>
      ) : (
        <FlatList
          data={tenders}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          refreshing={isLoading}
          onRefresh={() => {
            queryClient.invalidateQueries({ queryKey: ['tenders', status] });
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
