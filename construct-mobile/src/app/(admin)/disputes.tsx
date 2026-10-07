import { useState, useEffect } from 'react';
import { View, Text, FlatList, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { supabase } from '../../lib/supabase/client';
import Toast from 'react-native-toast-message';

export default function AdminDisputes() {
  const [disputes, setDisputes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDisputes();
  }, []);

  const fetchDisputes = async () => {
    setIsLoading(true);
    // Note: Assuming a 'disputes' table or fetching tenders with 'disputed' status
    // For now, let's fetch tenders that are in dispute
    const { data } = await supabase
      .from('tenders')
      .select('*, client:profiles!tenders_client_id_fkey(full_name)')
      .eq('status', 'disputed');
    
    setDisputes(data || []);
    setIsLoading(false);
  };

  const handleResolve = async (tenderId: string, resolution: string) => {
    try {
      const { error } = await supabase.rpc('resolve_dispute', { 
        p_tender_id: tenderId,
        p_resolution_details: resolution 
      });
      if (error) throw error;
      
      Toast.show({ type: 'success', text1: 'Success', text2: 'Dispute resolved' });
      fetchDisputes();
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Error', text2: err.message });
    }
  };

  if (isLoading && disputes.length === 0) return <View className="flex-1 justify-center items-center"><ActivityIndicator size="large" /></View>;

  return (
    <View className="flex-1 bg-background p-4">
      <Text className="text-2xl font-bold text-foreground mb-6">Disputes</Text>
      
      {disputes.length === 0 ? (
        <Text className="text-muted-foreground text-center mt-10">No active disputes.</Text>
      ) : (
        <FlatList
          data={disputes}
          keyExtractor={(item) => item.id}
          refreshing={isLoading}
          onRefresh={fetchDisputes}
          renderItem={({ item }) => (
            <View className="bg-card p-4 rounded-xl shadow-sm mb-4">
              <Text className="text-lg font-bold text-foreground">{item.title}</Text>
              <Text className="text-muted-foreground mb-4">Client: {item.client?.full_name}</Text>
              
              <View className="flex-row gap-2">
                <TouchableOpacity 
                  className="flex-1 bg-primary py-2 rounded items-center"
                  onPress={() => handleResolve(item.id, 'Resolved in favor of client')}
                >
                  <Text className="text-primary-foreground font-bold">Resolve (Client)</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  className="flex-1 bg-secondary py-2 rounded items-center"
                  onPress={() => handleResolve(item.id, 'Resolved in favor of contractor')}
                >
                  <Text className="text-secondary-foreground font-bold">Resolve (Contractor)</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}
