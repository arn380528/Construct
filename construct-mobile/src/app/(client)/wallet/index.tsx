import { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, Alert, TextInput } from 'react-native';
import { supabase } from '../../../lib/supabase/client';
import { useProfile } from '../../../lib/auth/useProfile';
import Toast from 'react-native-toast-message';

export default function ClientWallet() {
  const { profile } = useProfile();
  const [balance, setBalance] = useState<number>(0);
  const [isLoadingBalance, setIsLoadingBalance] = useState(true);
  const [amount, setAmount] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const fetchBalance = async () => {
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
      console.error('Error fetching balance:', e);
    } finally {
      setIsLoadingBalance(false);
    }
  };

  useEffect(() => {
    if (profile?.id) {
      fetchBalance();
    }
  }, [profile?.id]);

  const handleAddFunds = async () => {
    const num = parseFloat(amount.trim());
    if (!Number.isFinite(num) || num <= 0) {
      Toast.show({ type: 'error', text1: 'Invalid amount', text2: 'Please enter a valid positive amount' });
      return;
    }
    
    setIsAdding(true);
    try {
      const { error } = await supabase.rpc('add_funds', { p_amount: num });
      if (error) throw error;
      
      Toast.show({ type: 'success', text1: 'Success', text2: `₹${num.toLocaleString('en-IN')} added to wallet` });
      setAmount('');
      fetchBalance();
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Error', text2: err.message });
    } finally {
      setIsAdding(false);
    }
  };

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

      <View className="bg-card p-4 rounded-xl shadow-sm">
        <Text className="text-lg font-bold text-foreground mb-4">Add Simulated Funds</Text>
        <TextInput
          className="bg-input rounded-md px-4 py-3 text-foreground mb-4"
          placeholder="Amount (₹)"
          placeholderTextColor="#999"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />
        <TouchableOpacity 
          className="bg-primary py-3 rounded-md items-center"
          onPress={handleAddFunds}
          disabled={isAdding || !amount.trim()}
        >
          {isAdding ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-primary-foreground font-bold">Add to Wallet</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
