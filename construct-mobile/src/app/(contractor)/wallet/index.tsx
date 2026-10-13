import { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { supabase } from '../../../lib/supabase/client';
import { useProfile } from '../../../lib/auth/useProfile';

export default function ContractorWallet() {
  const { profile } = useProfile();
  const [balance, setBalance] = useState<number>(0);
  const [isLoadingBalance, setIsLoadingBalance] = useState(true);

  useEffect(() => {
    async function fetchBalance() {
      if (!profile?.id) return;
      setIsLoadingBalance(true);
      try {
        const { data: wallet } = await supabase
          .from('wallets')
          .select('id')
          .eq('user_id', profile.id)
          .single();

        if (wallet?.id) {
          const { data: bData } = await supabase
            .from('wallet_balances')
            .select('balance')
            .eq('wallet_id', wallet.id)
            .single();
          setBalance(parseFloat(bData?.balance || '0'));
        }
      } catch (e) {
        console.error('Error fetching contractor wallet balance:', e);
      } finally {
        setIsLoadingBalance(false);
      }
    }
    fetchBalance();
  }, [profile?.id]);

  if (!profile) return <View className="flex-1 justify-center items-center"><ActivityIndicator size="large" /></View>;

  return (
    <ScrollView className="flex-1 bg-background p-4">
      <Text className="text-2xl font-bold text-foreground mb-6">Wallet</Text>
      
      <View className="bg-card p-6 rounded-xl shadow-sm mb-6 items-center">
        <Text className="text-muted-foreground mb-2">Available Balance</Text>
        {isLoadingBalance ? (
          <ActivityIndicator size="small" />
        ) : (
          <Text className="text-4xl font-bold text-primary">₹{balance.toLocaleString('en-IN')}</Text>
        )}
      </View>
      
      <View className="bg-card p-6 rounded-xl shadow-sm items-center">
        <Text className="text-muted-foreground text-center">
          Funds from approved milestones are automatically credited to your wallet balance.
        </Text>
      </View>
    </ScrollView>
  );
}
