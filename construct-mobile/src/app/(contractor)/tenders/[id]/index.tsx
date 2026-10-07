import { useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useQuery, useMutation } from '@tanstack/react-query';
import { supabase } from '../../../../lib/supabase/client';
import { submitBid } from '../../../../lib/data/bids';
import Toast from 'react-native-toast-message';

export default function ContractorTenderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [bidAmount, setBidAmount] = useState('');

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

  const { data: myBid } = useQuery({
    queryKey: ['bid', id],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('bids')
        .select('*')
        .eq('tender_id', id!)
        .eq('contractor_id', user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id
  });

  const bidMutation = useMutation({
    mutationFn: async () => {
      const amount = parseFloat(bidAmount);
      if (isNaN(amount) || amount <= 0) throw new Error('Invalid bid amount');
      // For mobile MVP, auto-compute 3 standard milestones
      const milestones = [
        { title: 'Advance', percentage: 20, amount: amount * 0.2 },
        { title: 'Work in Progress', percentage: 50, amount: amount * 0.5 },
        { title: 'Completion', percentage: 30, amount: amount * 0.3 }
      ];
      await submitBid(id!, amount, milestones);
    },
    onSuccess: () => {
      Toast.show({ type: 'success', text1: 'Success', text2: 'Bid submitted successfully' });
      router.back();
    },
    onError: (error: any) => {
      Toast.show({ type: 'error', text1: 'Error', text2: error.message });
    }
  });

  if (isLoading) return <View className="flex-1 justify-center items-center"><ActivityIndicator size="large" /></View>;
  if (!tender) return <View className="flex-1 justify-center items-center"><Text>Not found</Text></View>;

  return (
    <KeyboardAvoidingView 
      className="flex-1 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView className="flex-1 p-4">
      <Text className="text-2xl font-bold text-foreground">{tender.title || 'Untitled'}</Text>
      <Text className="text-muted-foreground mb-4">{(tender.categories as any)?.name}</Text>

      <View className="bg-card p-4 rounded-lg border border-border mb-4 shadow-sm">
        <Text className="text-lg font-bold text-card-foreground mb-2">Project Details</Text>
        <Text className="text-foreground">{tender.description}</Text>
        {tender.budget_min && tender.budget_max && (
          <Text className="text-foreground mt-2 font-medium">Budget: ₹{tender.budget_min} - ₹{tender.budget_max}</Text>
        )}
      </View>

      {myBid ? (
        <View className="bg-primary/10 p-4 rounded-lg border border-primary/20 mb-4 shadow-sm">
          <Text className="text-lg font-bold text-primary mb-2">Your Bid</Text>
          <Text className="text-foreground font-medium mb-1">Amount: ₹{myBid.amount.toLocaleString()}</Text>
          <Text className="text-muted-foreground">Status: {myBid.status}</Text>
        </View>
      ) : tender.status === 'open' ? (
        <View className="bg-card p-4 rounded-lg border border-border mt-4">
          <Text className="text-lg font-bold text-card-foreground mb-4">Submit a Bid</Text>
          <Text className="text-foreground mb-1">Total Bid Amount (₹)</Text>
          <TextInput
            className="bg-input rounded-md p-3 mb-4 text-foreground"
            keyboardType="numeric"
            value={bidAmount}
            onChangeText={setBidAmount}
            placeholder="e.g. 150000"
          />
          <TouchableOpacity 
            className="bg-primary p-4 rounded-md items-center"
            onPress={() => bidMutation.mutate()}
            disabled={bidMutation.isPending}
          >
            <Text className="text-primary-foreground font-bold">
              {bidMutation.isPending ? 'Submitting...' : 'Submit Bid'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View className="bg-muted p-4 rounded-lg mt-4">
          <Text className="text-muted-foreground text-center">Tender is no longer open for bidding.</Text>
        </View>
      )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
