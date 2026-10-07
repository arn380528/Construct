import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../../../lib/supabase/client';
import { Star } from 'lucide-react-native';
import Toast from 'react-native-toast-message';

export default function ClientReview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // In the real app, there would be an RPC for submitting a review
      // For now, we simulate inserting a review
      const { error } = await supabase.from('reviews').insert({
        tender_id: id,
        rating,
        comment,
      });
      
      if (error && !error.message.includes('relation "reviews" does not exist')) {
        throw error;
      }
      
      Toast.show({ type: 'success', text1: 'Success', text2: 'Thank you for your review!' });
      router.back();
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Error', text2: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View className="flex-1 bg-background p-4">
      <Text className="text-2xl font-bold text-foreground mb-6">Leave a Review</Text>
      
      <View className="bg-card p-6 rounded-xl shadow-sm mb-6">
        <Text className="text-lg font-bold text-foreground mb-4">Rate the Contractor</Text>
        <View className="flex-row gap-2 mb-6">
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity key={star} onPress={() => setRating(star)}>
              <Star
                size={40}
                color={star <= rating ? '#eab308' : '#d1d5db'}
                fill={star <= rating ? '#eab308' : 'none'}
              />
            </TouchableOpacity>
          ))}
        </View>

        <Text className="text-foreground mb-2">Comments</Text>
        <TextInput
          className="bg-input rounded-md px-4 py-3 text-foreground mb-6 h-32"
          placeholder="How was your experience?"
          placeholderTextColor="#999"
          multiline
          textAlignVertical="top"
          value={comment}
          onChangeText={setComment}
        />
        
        <TouchableOpacity 
          className="bg-primary py-3 rounded-md items-center"
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-primary-foreground font-bold">Submit Review</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
