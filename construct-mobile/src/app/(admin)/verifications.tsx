import { useState, useEffect } from 'react';
import { View, Text, FlatList, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { supabase } from '../../lib/supabase/client';
import Toast from 'react-native-toast-message';

export default function AdminVerifications() {
  const [queue, setQueue] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchQueue();
  }, []);

  const fetchQueue = async () => {
    setIsLoading(true);
    // Find credentials with pending review
    const { data, error } = await supabase
      .from('credentials')
      .select('*, contractor:profiles!credentials_contractor_id_fkey(full_name, company_name)')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching credentials:', error);
    }
    setQueue(data || []);
    setIsLoading(false);
  };

  const handleReview = async (credentialId: string, action: 'approved' | 'rejected') => {
    try {
      const { error } = await supabase.rpc('review_credential', { 
        p_credential_id: credentialId,
        p_approve: action === 'approved',
        p_rejection_reason: action === 'rejected' ? 'Document rejected by admin review' : null,
      });
      if (error) throw error;
      
      Toast.show({ type: 'success', text1: 'Success', text2: `Credential ${action}` });
      fetchQueue();
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Error', text2: err.message });
    }
  };

  if (isLoading && queue.length === 0) return <View className="flex-1 justify-center items-center"><ActivityIndicator size="large" /></View>;

  return (
    <View className="flex-1 bg-background p-4">
      <Text className="text-2xl font-bold text-foreground mb-6">Verification Queue</Text>
      
      {queue.length === 0 ? (
        <Text className="text-muted-foreground text-center mt-10">No pending verifications.</Text>
      ) : (
        <FlatList
          data={queue}
          keyExtractor={(item) => item.id}
          refreshing={isLoading}
          onRefresh={fetchQueue}
          renderItem={({ item }) => (
            <View className="bg-card p-4 rounded-xl shadow-sm mb-4">
              <Text className="text-lg font-bold text-foreground">
                {item.contractor?.full_name || 'Contractor'}
              </Text>
              {item.contractor?.company_name && (
                <Text className="text-muted-foreground">{item.contractor.company_name}</Text>
              )}
              <Text className="text-sm font-semibold text-primary mt-1">
                Type: {item.type?.replace('_', ' ').toUpperCase()}
              </Text>
              <Text className="text-xs text-muted-foreground mb-4">
                Path: {item.file_path}
              </Text>
              
              <View className="flex-row gap-2">
                <TouchableOpacity 
                  className="flex-1 bg-green-500 py-2 rounded items-center"
                  onPress={() => handleReview(item.id, 'approved')}
                >
                  <Text className="text-white font-bold">Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  className="flex-1 bg-destructive py-2 rounded items-center"
                  onPress={() => handleReview(item.id, 'rejected')}
                >
                  <Text className="text-destructive-foreground font-bold">Reject</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}
