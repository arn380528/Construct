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
    // Fetch milestones in dispute
    const { data, error } = await supabase
      .from('milestones')
      .select('*, tenders(title, client:profiles!tenders_client_id_fkey(full_name))')
      .eq('disputed', true)
      .order('dispute_raised_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching disputes:', error);
    }
    setDisputes(data || []);
    setIsLoading(false);
  };

  const handleResolve = async (milestoneId: string, resolution: string) => {
    try {
      const { error } = await supabase.rpc('resolve_dispute', { 
        p_milestone_id: milestoneId,
        p_resolution: resolution 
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
              <Text className="text-lg font-bold text-foreground">{item.tenders?.title || item.title}</Text>
              <Text className="text-sm font-semibold text-primary">Milestone: {item.title}</Text>
              <Text className="text-muted-foreground mt-1">Client: {item.tenders?.client?.full_name}</Text>
              <Text className="text-sm text-foreground bg-muted p-2 rounded my-2">Reason: {item.dispute_reason}</Text>
              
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
