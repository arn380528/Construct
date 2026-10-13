import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../../../lib/supabase/client';
import { awardBid } from '../../../../lib/data/bids';
import Toast from 'react-native-toast-message';

export default function TenderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();

  const { data: tender, isLoading } = useQuery({
    queryKey: ['tender', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tenders')
        .select('*, categories(name)')
        .eq('id', id!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!id
  });

  const { data: bids } = useQuery({
    queryKey: ['tenders', id, 'bids'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bids')
        .select('*, contractor:profiles!bids_contractor_id_fkey(full_name, company_name)')
        .eq('tender_id', id!);
      if (error) throw error;
      return data;
    },
    enabled: tender?.status === 'open' || tender?.status === 'awarded'
  });

  const awardMutation = useMutation({
    mutationFn: async (bidId: string) => awardBid(id!, bidId),
    onSuccess: () => {
      Toast.show({ type: 'success', text1: 'Success', text2: 'Bid awarded successfully' });
      queryClient.invalidateQueries({ queryKey: ['tender', id] });
      queryClient.invalidateQueries({ queryKey: ['tenders', id, 'bids'] });
    },
    onError: (error: any) => Toast.show({ type: 'error', text1: 'Error', text2: error.message })
  });

  if (isLoading) return <View className="flex-1 justify-center items-center"><ActivityIndicator size="large" /></View>;
  if (!tender) return <View className="flex-1 justify-center items-center"><Text>Not found</Text></View>;

  return (
    <ScrollView className="flex-1 bg-background p-4">
      <Text className="text-2xl font-bold text-foreground">{tender.title || 'Untitled'}</Text>
      <Text className="text-muted-foreground mb-4">{(tender.categories as any)?.name} • {tender.status}</Text>
      
      <View className="bg-card p-4 rounded-lg border border-border mb-4 shadow-sm">
        <Text className="text-lg font-bold text-card-foreground mb-2">Project Details</Text>
        <Text className="text-foreground">{tender.description}</Text>
        {tender.budget_min && tender.budget_max && (
          <Text className="text-foreground mt-2 font-medium">Budget: ₹{tender.budget_min} - ₹{tender.budget_max}</Text>
        )}
      </View>

      {tender.estimate_range ? (
        <View className="bg-primary/10 p-4 rounded-lg border border-primary/20 mb-4 shadow-sm">
          <Text className="text-lg font-bold text-primary mb-2">AI Estimate</Text>
          <Text className="text-foreground font-medium">Estimated cost: {tender.estimate_range}</Text>
          {tender.status === 'draft' && (
            <TouchableOpacity 
              className="mt-2 bg-primary/20 px-4 py-2 rounded-md self-start"
              onPress={() => router.push(`/(client)/tenders/${id}/chat` as any)}
            >
              <Text className="text-primary font-medium">Chat with AI Estimator</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : tender.status === 'draft' ? (
        <View className="bg-primary/10 p-4 rounded-lg border border-primary/20 mb-4 shadow-sm">
          <Text className="text-lg font-bold text-primary mb-1">AI Estimate</Text>
          <Text className="text-foreground text-sm mb-3">Get itemized cost estimates and milestones powered by AI.</Text>
          <TouchableOpacity 
            className="bg-primary px-4 py-2 rounded-md self-start"
            onPress={() => router.push(`/(client)/tenders/${id}/chat` as any)}
          >
            <Text className="text-primary-foreground font-medium">Open AI Estimator</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {(tender.status === 'open' || tender.status === 'awarded') && (
        <View className="bg-card p-4 rounded-lg border border-border mt-4 mb-8">
          <Text className="text-lg font-bold text-card-foreground mb-4">Bids</Text>
          {!bids || bids.length === 0 ? (
            <Text className="text-muted-foreground">No bids received yet.</Text>
          ) : (
            bids.map((bid) => (
              <View key={bid.id} className={`border border-border p-3 rounded-lg mb-3 ${bid.status === 'awarded' ? 'border-primary bg-primary/5' : ''}`}>
                <Text className="font-bold text-foreground">{(bid.contractor as any)?.company_name || (bid.contractor as any)?.full_name}</Text>
                <Text className="text-muted-foreground mb-2">Bid Amount: ₹{bid.amount.toLocaleString()}</Text>
                {tender.status === 'open' && (
                  <TouchableOpacity 
                    className="bg-primary py-2 px-4 rounded-md items-center mt-2"
                    onPress={() => awardMutation.mutate(bid.id)}
                    disabled={awardMutation.isPending}
                  >
                    <Text className="text-primary-foreground font-bold">Award Project</Text>
                  </TouchableOpacity>
                )}
                {bid.status === 'awarded' && (
                  <View className="bg-primary py-1 px-3 rounded-md self-start mt-2">
                    <Text className="text-primary-foreground font-bold text-xs uppercase">Awarded</Text>
                  </View>
                )}
              </View>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
}
