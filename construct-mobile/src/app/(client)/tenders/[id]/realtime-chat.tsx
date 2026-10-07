import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, ActivityIndicator, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../../../lib/supabase/client';
import { useRealtimeMessages } from '../../../../lib/chat/use-realtime-messages';
import { useProfile } from '../../../../lib/auth/useProfile';
import { Send } from 'lucide-react-native';
import Toast from 'react-native-toast-message';

export default function ClientRealtimeChat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [input, setInput] = useState('');
  const { profile } = useProfile();
  
  const { data: tender, isLoading: isLoadingTender } = useQuery({
    queryKey: ['tender_for_chat', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tenders')
        .select('*')
        .eq('id', id!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!id
  });

  const { messages, isLoading: isLoadingMessages, error } = useRealtimeMessages(tender?.awarded_bid_id || '');

  const handleSend = async () => {
    if (!input.trim() || !tender?.awarded_bid_id || !profile) return;
    
    const body = input.trim();
    setInput('');
    
    const { error } = await supabase
      .from('messages')
      .insert({
        bid_id: tender.awarded_bid_id,
        sender_id: profile.id,
        body
      });
      
    if (error) {
      Toast.show({ type: 'error', text1: 'Error', text2: error.message });
    }
  };

  if (isLoadingTender || isLoadingMessages) return <View className="flex-1 justify-center items-center"><ActivityIndicator size="large" /></View>;
  if (!tender?.awarded_bid_id) return <View className="flex-1 justify-center items-center"><Text>Tender has not been awarded yet.</Text></View>;

  return (
    <KeyboardAvoidingView 
      className="flex-1 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View className="flex-1 p-4">
        {error && <Text className="text-destructive mb-4">{error}</Text>}
        {messages.length === 0 ? (
          <View className="flex-1 justify-center items-center p-4">
            <Text className="text-muted-foreground text-center">No messages yet. Send a message to the contractor.</Text>
          </View>
        ) : (
          <FlatList
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: 20 }}
            renderItem={({ item }) => {
              const isMe = item.sender_id === profile?.id;
              return (
                <View className={`mb-4 max-w-[80%] rounded-lg p-3 ${isMe ? 'bg-primary self-end' : 'bg-muted self-start'}`}>
                  <Text className={isMe ? 'text-primary-foreground' : 'text-foreground'}>
                    {item.body}
                  </Text>
                </View>
              );
            }}
          />
        )}
      </View>

      <View className="p-4 border-t border-border flex-row items-center bg-card">
        <TextInput
          className="flex-1 bg-input rounded-full px-4 py-2 mr-2 text-foreground"
          placeholder="Type a message..."
          placeholderTextColor="#999"
          value={input}
          onChangeText={setInput}
        />
        <TouchableOpacity 
          className="bg-primary w-10 h-10 rounded-full justify-center items-center"
          onPress={handleSend}
          disabled={!input.trim()}
        >
          <Send size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
