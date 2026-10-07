import { View, Text, TouchableOpacity, FlatList, ActivityIndicator, Alert } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../../lib/supabase/client';
import { createDraftTender } from '../../../lib/data/tenders';
import { router } from 'expo-router';
import { useState } from 'react';
import { ChevronRight } from 'lucide-react-native';
import Toast from 'react-native-toast-message';

export default function NewTender() {
  const [creating, setCreating] = useState(false);

  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('is_active', true)
        .order('name');
      if (error) throw error;
      return data;
    }
  });

  async function handleSelect(slug: string) {
    setCreating(true);
    const result = await createDraftTender(slug);
    if (result.ok) {
      router.replace(`/(client)/tenders/${result.id}/edit`);
    } else {
      Toast.show({ type: 'error', text1: 'Error', text2: result.error });
      setCreating(false);
    }
  }

  return (
    <View className="flex-1 bg-background p-4">
      <Text className="text-2xl font-bold text-foreground mb-2">What do you need help with?</Text>
      <Text className="text-muted-foreground mb-6">Select a category for your project.</Text>

      {isLoading ? (
        <ActivityIndicator size="large" />
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              className="flex-row items-center justify-between bg-card border border-border p-4 rounded-lg mb-3"
              onPress={() => handleSelect(item.slug)}
              disabled={creating}
            >
              <View className="flex-1 pr-4">
                <Text className="text-lg font-semibold text-card-foreground">{item.name}</Text>
                {item.description && (
                  <Text className="text-sm text-muted-foreground mt-1" numberOfLines={2}>
                    {item.description}
                  </Text>
                )}
              </View>
              <ChevronRight size={20} color="#999" />
            </TouchableOpacity>
          )}
        />
      )}
      
      {creating && (
        <View className="absolute inset-0 bg-black/20 justify-center items-center">
          <View className="bg-card p-6 rounded-lg items-center">
            <ActivityIndicator size="large" className="mb-4" />
            <Text className="text-card-foreground font-medium">Creating draft...</Text>
          </View>
        </View>
      )}
    </View>
  );
}
