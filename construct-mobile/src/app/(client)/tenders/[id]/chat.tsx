import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, ActivityIndicator, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../../../lib/supabase/client';
import { sendEstimateMessage } from '../../../../lib/api/estimate-chat';
import { Send } from 'lucide-react-native';
import Toast from 'react-native-toast-message';

export default function EstimateChat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [input, setInput] = useState('');
  const queryClient = useQueryClient();

  const { data: estimate, isLoading } = useQuery({
    queryKey: ['estimate', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('estimates')
        .select('*')
        .eq('tender_id', id!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id
  });

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      return sendEstimateMessage(id!, message ? [{ role: 'user', content: message }] : []);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['estimate', id] });
      setInput('');
    },
    onError: (error: any) => {
      Toast.show({ type: 'error', text1: 'Error', text2: error.message });
    }
  });

  const handleSend = () => {
    if (!input.trim()) return;
    chatMutation.mutate(input);
  };

  const handleStart = () => {
    chatMutation.mutate('');
  };

  if (isLoading) return <View className="flex-1 justify-center items-center"><ActivityIndicator size="large" /></View>;

  const transcript = estimate?.chat_transcript || [];

  return (
    <KeyboardAvoidingView 
      className="flex-1 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View className="flex-1 p-4">
        {transcript.length === 0 ? (
          <View className="flex-1 justify-center items-center p-4">
            <Text className="text-xl font-bold text-foreground mb-2">Estimate Assistant</Text>
            <Text className="text-muted-foreground text-center mb-6">
              I can help you build a detailed cost estimate and milestones based on your tender details.
            </Text>
            <TouchableOpacity 
              className="bg-primary px-6 py-3 rounded-md"
              onPress={handleStart}
              disabled={chatMutation.isPending}
            >
              <Text className="text-primary-foreground font-bold">
                {chatMutation.isPending ? 'Starting...' : 'Start Estimate Generation'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={transcript}
            keyExtractor={(_, index) => index.toString()}
            contentContainerStyle={{ paddingBottom: 20 }}
            renderItem={({ item }) => (
              <View className={`mb-4 max-w-[80%] rounded-lg p-3 ${item.role === 'user' ? 'bg-primary self-end' : 'bg-muted self-start'}`}>
                <Text className={item.role === 'user' ? 'text-primary-foreground' : 'text-foreground'}>
                  {item.content}
                </Text>
              </View>
            )}
          />
        )}
      </View>

      {transcript.length > 0 && (
        <View className="p-4 border-t border-border flex-row items-center bg-card">
          <TextInput
            className="flex-1 bg-input rounded-full px-4 py-2 mr-2 text-foreground"
            placeholder="Type your answer..."
            placeholderTextColor="#999"
            value={input}
            onChangeText={setInput}
            editable={!chatMutation.isPending}
          />
          <TouchableOpacity 
            className="bg-primary w-10 h-10 rounded-full justify-center items-center"
            onPress={handleSend}
            disabled={chatMutation.isPending || !input.trim()}
          >
            {chatMutation.isPending ? <ActivityIndicator size="small" color="#fff" /> : <Send size={20} color="#fff" />}
          </TouchableOpacity>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
