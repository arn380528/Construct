import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { supabase } from '../../../../lib/supabase/client';
import { saveTenderDraft, updateTenderPhotos, deleteDraftTender, publishTender } from '../../../../lib/data/tenders';
import { sendEstimateMessage } from '../../../../lib/api/estimate-chat';
import { DynamicForm } from '../../../../components/forms/DynamicForm';
import { FormSchema } from '../../../../lib/forms/schema-types';
import * as ImagePicker from 'expo-image-picker';
import { decode } from 'base64-arraybuffer';
import Toast from 'react-native-toast-message';

export default function TenderWizard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [step, setStep] = useState(1);
  const [photos, setPhotos] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const { data: tender, isLoading } = useQuery({
    queryKey: ['tender', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tenders')
        .select('*, categories(name, form_schema)')
        .eq('id', id!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!id
  });

  const { control, handleSubmit, getValues } = useForm({
    defaultValues: {
      title: tender?.title || '',
      description: tender?.description || '',
      city: tender?.city || '',
      area: tender?.area || '',
      budget_min: tender?.budget_min?.toString() || '',
      budget_max: tender?.budget_max?.toString() || '',
      details: tender?.details || {},
    },
    values: tender ? {
      title: tender.title || '',
      description: tender.description || '',
      city: tender.city || '',
      area: tender.area || '',
      budget_min: tender.budget_min?.toString() || '',
      budget_max: tender.budget_max?.toString() || '',
      details: tender.details || {},
    } : undefined
  });

  if (isLoading || !tender) return (
    <View className="flex-1 justify-center items-center"><ActivityIndicator size="large" /></View>
  );

  const category = tender.categories as any;
  const formSchema = category?.form_schema as FormSchema | undefined;

  async function handleNext() {
    if (step < 4) setStep(step + 1);
  }

  async function handleBack() {
    if (step > 1) setStep(step - 1);
  }

  async function handlePickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.7,
      base64: true,
    });
    if (!result.canceled && result.assets[0].base64) {
      setSaving(true);
      const filename = `photo_${Date.now()}.jpg`;
      const path = `${id}/${filename}`;
      const { error } = await supabase.storage.from('tender-photos').upload(path, decode(result.assets[0].base64), {
        contentType: 'image/jpeg',
      });
      if (error) {
        Toast.show({ type: 'error', text1: 'Upload Error', text2: error.message });
      } else {
        const newPhotos = [...(tender.photos || []), path];
        await updateTenderPhotos(id!, newPhotos);
        // We'd ideally refetch or update state
        Toast.show({ type: 'success', text1: 'Success', text2: 'Photo uploaded (reload to see it, simplified for proto)' });
      }
      setSaving(false);
    }
  }

  const onSubmit = async (data: any) => {
    setSaving(true);
    const result = await saveTenderDraft(id!, data);
    if (!result.ok) {
      Toast.show({ type: 'error', text1: 'Error', text2: result.error });
      setSaving(false);
      return;
    }
    
    // Auto-generate estimate
    try {
      const aiData = await sendEstimateMessage(id!, []);
      const estimateRange: [number, number] | null = aiData.estimate_range
        || (aiData.estimate?.totalMin && aiData.estimate?.totalMax
            ? [aiData.estimate.totalMin, aiData.estimate.totalMax]
            : null);

      if (estimateRange) {
        const pubResult = await publishTender(id!, estimateRange);
        if (pubResult.ok) {
          Toast.show({ type: 'success', text1: 'Success', text2: 'Tender published with AI estimate!' });
          router.replace(`/(client)/tenders/${id}`);
          return;
        }
      } else if (aiData.status === 'need_more_info') {
        Toast.show({ type: 'info', text1: 'Estimate Assistant', text2: 'Draft saved. Please answer questions to finalize estimate.' });
        router.replace(`/(client)/tenders/${id}/chat` as any);
        return;
      }
    } catch(e: any) {
      Toast.show({ type: 'info', text1: 'Warning', text2: 'Draft saved, but AI estimate failed: ' + e.message });
      router.replace(`/(client)/tenders/${id}`);
      return;
    }
    
    setSaving(false);
  };

  return (
    <KeyboardAvoidingView 
      className="flex-1 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View className="px-4 py-3 border-b border-border flex-row items-center justify-between">
        <Text className="text-lg font-bold text-foreground">Step {step} of 4</Text>
        <Text className="text-muted-foreground">{category?.name}</Text>
      </View>
      
      <ScrollView className="flex-1 p-4">
        {step === 1 && formSchema && (
          <View>
            <Text className="text-xl font-bold mb-4 text-foreground">Project Details</Text>
            <Controller
              control={control}
              name="details"
              render={({ field: { onChange, value } }) => (
                <DynamicForm schema={formSchema} control={control as any} />
              )}
            />
          </View>
        )}

        {step === 2 && (
          <View>
            <Text className="text-xl font-bold mb-4 text-foreground">Basics & Budget</Text>
            
            <Text className="text-foreground mb-1">Title</Text>
            <Controller
              control={control}
              name="title"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  className="bg-input rounded-md p-3 mb-4 text-foreground"
                  value={value}
                  onChangeText={onChange}
                  placeholder="e.g. Bathroom Renovation"
                />
              )}
            />

            <Text className="text-foreground mb-1">Description</Text>
            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  className="bg-input rounded-md p-3 mb-4 text-foreground"
                  value={value}
                  onChangeText={onChange}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              )}
            />
            
            <View className="flex-row gap-4 mb-4">
              <View className="flex-1">
                <Text className="text-foreground mb-1">City</Text>
                <Controller
                  control={control}
                  name="city"
                  render={({ field: { onChange, value } }) => (
                    <TextInput className="bg-input rounded-md p-3 text-foreground" value={value} onChangeText={onChange} />
                  )}
                />
              </View>
              <View className="flex-1">
                <Text className="text-foreground mb-1">Min Budget</Text>
                <Controller
                  control={control}
                  name="budget_min"
                  render={({ field: { onChange, value } }) => (
                    <TextInput className="bg-input rounded-md p-3 text-foreground" value={value} onChangeText={onChange} keyboardType="numeric" />
                  )}
                />
              </View>
            </View>
          </View>
        )}

        {step === 3 && (
          <View>
            <Text className="text-xl font-bold mb-4 text-foreground">Photos</Text>
            <TouchableOpacity onPress={handlePickPhoto} className="bg-secondary p-4 rounded-md items-center mb-4 border border-dashed border-muted-foreground">
              <Text className="text-secondary-foreground font-medium">Pick a photo from camera roll</Text>
            </TouchableOpacity>
            <Text className="text-muted-foreground">{tender.photos?.length || 0} photos uploaded.</Text>
          </View>
        )}

        {step === 4 && (
          <View>
            <Text className="text-xl font-bold mb-4 text-foreground">Review & Publish</Text>
            <Text className="text-muted-foreground mb-4">You are about to publish this tender. Contractors will be able to see it and place bids.</Text>
            <TouchableOpacity onPress={handleSubmit(onSubmit)} disabled={saving} className="bg-primary p-4 rounded-md items-center">
              <Text className="text-primary-foreground font-bold">{saving ? 'Publishing...' : 'Publish Tender'}</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
      
      <View className="p-4 border-t border-border flex-row justify-between bg-card">
        {step > 1 ? (
          <TouchableOpacity onPress={handleBack} className="px-4 py-2 bg-secondary rounded-md">
            <Text className="text-secondary-foreground">Back</Text>
          </TouchableOpacity>
        ) : <View />}
        
        {step < 4 && (
          <TouchableOpacity onPress={handleNext} className="px-4 py-2 bg-primary rounded-md">
            <Text className="text-primary-foreground font-bold">Next</Text>
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
