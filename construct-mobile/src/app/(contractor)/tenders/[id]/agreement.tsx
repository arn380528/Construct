import { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { supabase } from '../../../../lib/supabase/client';
import { useProfile } from '../../../../lib/auth/useProfile';
import Toast from 'react-native-toast-message';

export default function ContractorAgreement() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useProfile();
  
  const [agreement, setAgreement] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    setIsLoading(true);
    
    const { data: agreementData } = await supabase
      .from('agreements')
      .select('*')
      .eq('tender_id', id!)
      .maybeSingle();
      
    setAgreement(agreementData);
    setIsLoading(false);
  };
  
  const handleAccept = async () => {
    if (!agreement) return;
    try {
      const { error } = await supabase.rpc('accept_agreement', { p_agreement_id: agreement.id });
      if (error) throw error;
      Toast.show({ type: 'success', text1: 'Success', text2: 'Agreement accepted' });
      fetchData();
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Error', text2: err.message });
    }
  };

  const downloadAndViewPDF = async () => {
    if (!agreement) return;
    try {
      const { data, error } = await supabase.storage
        .from('agreements')
        .createSignedUrl(`agreement_${agreement.id}.pdf`, 60);
        
      if (error || !data) {
        const apiUrl = process.env.EXPO_PUBLIC_SITE_URL || 'http://localhost:3000';
        const { data: session } = await supabase.auth.getSession();
        const token = session.session?.access_token;
        
        const fileUri = `${FileSystem.documentDirectory}agreement_${agreement.id}.pdf`;
        const { uri } = await FileSystem.downloadAsync(`${apiUrl}/api/tenders/${id}/agreement/pdf`, fileUri, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri);
        } else {
          Toast.show({ type: 'error', text1: 'Error', text2: 'Sharing not available' });
        }
        return;
      }
      
      const fileUri = `${FileSystem.documentDirectory}agreement_${agreement.id}.pdf`;
      const { uri } = await FileSystem.downloadAsync(data.signedUrl, fileUri);
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      } else {
        Toast.show({ type: 'error', text1: 'Error', text2: 'Sharing not available' });
      }
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Could not open PDF: ' + err.message });
    }
  };

  if (isLoading) return <View className="flex-1 justify-center items-center"><ActivityIndicator size="large" /></View>;

  return (
    <ScrollView className="flex-1 bg-background p-4">
      <Text className="text-2xl font-bold text-foreground mb-4">Agreement</Text>
      
      {!agreement ? (
        <View className="bg-card p-6 rounded-xl items-center shadow-sm">
          <Text className="text-foreground text-center">
            No agreement has been drafted yet. The client will generate the first draft.
          </Text>
        </View>
      ) : (
        <View className="bg-card p-4 rounded-xl shadow-sm mb-6">
          <Text className="text-lg font-bold text-foreground mb-2">Terms</Text>
          <Text className="text-foreground mb-4">{agreement.work_terms}</Text>
          
          <Text className="text-lg font-bold text-foreground mb-2">Finance</Text>
          <Text className="text-foreground mb-4">{agreement.finance_terms}</Text>
          
          <Text className="text-lg font-bold text-foreground mb-4">Total: ${agreement.total_amount}</Text>
          
          <View className="flex-row items-center mb-4">
            <Text className="text-foreground font-semibold">Status: </Text>
            <Text className="text-primary font-bold">{agreement.status.toUpperCase()}</Text>
          </View>

          {agreement.status === 'draft' && agreement.last_updated_by !== profile?.id && (
            <TouchableOpacity 
              className="bg-primary py-3 rounded-md items-center mt-4"
              onPress={handleAccept}
            >
              <Text className="text-primary-foreground font-bold">Accept Agreement</Text>
            </TouchableOpacity>
          )}

          {agreement.status === 'accepted' && (
            <TouchableOpacity 
              className="bg-secondary py-3 rounded-md items-center mt-4"
              onPress={downloadAndViewPDF}
            >
              <Text className="text-secondary-foreground font-bold">View PDF</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </ScrollView>
  );
}
