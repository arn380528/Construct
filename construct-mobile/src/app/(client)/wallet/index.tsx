import { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, Alert, TextInput } from 'react-native';
import { supabase } from '../../../lib/supabase/client';
import { useProfile } from '../../../lib/auth/useProfile';
import Toast from 'react-native-toast-message';

export default function ClientWallet() {
  const { profile, refetch } = useProfile();
  const [amount, setAmount] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const handleAddFunds = async () => {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) return;
    
    setIsAdding(true);
    try {
      const { error } = await supabase.rpc('add_funds', { p_amount: Number(amount) });
      if (error) throw error;
      
      Toast.show({ type: 'success', text1: 'Success', text2: `$${amount} added to wallet` });
      setAmount('');
      refetch();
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
        <Text className="text-4xl font-bold text-primary">${profile.wallet_balance || 0}</Text>
      </View>

      <View className="bg-card p-4 rounded-xl shadow-sm">
        <Text className="text-lg font-bold text-foreground mb-4">Add Funds</Text>
        <TextInput
          className="bg-input rounded-md px-4 py-3 text-foreground mb-4"
          placeholder="Amount (USD)"
          placeholderTextColor="#999"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />
        <TouchableOpacity 
          className="bg-primary py-3 rounded-md items-center"
          onPress={handleAddFunds}
          disabled={isAdding || !amount}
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
