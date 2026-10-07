import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Link, router } from 'expo-router';
import { supabase } from '../../lib/supabase/client';
import Toast from 'react-native-toast-message';

export default function Signup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'client' | 'contractor'>('client');
  const [loading, setLoading] = useState(false);

  async function handleSignup() {
    if (!name || !email || !password) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Please fill all fields' });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
          role,
        }
      }
    });

    if (error) {
      Toast.show({ type: 'error', text1: 'Error', text2: error.message });
    } else {
      Toast.show({ type: 'success', text1: 'Success', text2: 'Account created! Logging in...' });
      router.replace('/');
    }
    setLoading(false);
  }

  return (
    <KeyboardAvoidingView 
      className="flex-1 justify-center p-6 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Text className="text-3xl font-bold mb-6 text-foreground text-center">Create Account</Text>
      
      <View className="flex-row gap-4 mb-6">
        <TouchableOpacity 
          className={`flex-1 p-4 rounded-md border ${role === 'client' ? 'bg-primary border-primary' : 'bg-transparent border-input'}`}
          onPress={() => setRole('client')}
        >
          <Text className={`text-center font-medium ${role === 'client' ? 'text-primary-foreground' : 'text-foreground'}`}>Client</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          className={`flex-1 p-4 rounded-md border ${role === 'contractor' ? 'bg-primary border-primary' : 'bg-transparent border-input'}`}
          onPress={() => setRole('contractor')}
        >
          <Text className={`text-center font-medium ${role === 'contractor' ? 'text-primary-foreground' : 'text-foreground'}`}>Contractor</Text>
        </TouchableOpacity>
      </View>

      <View className="gap-4">
        <TextInput
          className="bg-input rounded-md p-4 text-foreground"
          placeholder="Full Name"
          placeholderTextColor="#666"
          value={name}
          onChangeText={setName}
        />
        <TextInput
          className="bg-input rounded-md p-4 text-foreground"
          placeholder="Email"
          placeholderTextColor="#666"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          className="bg-input rounded-md p-4 text-foreground"
          placeholder="Password"
          placeholderTextColor="#666"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        
        <TouchableOpacity
          className="bg-primary p-4 rounded-md mt-2"
          onPress={handleSignup}
          disabled={loading}
        >
          <Text className="text-primary-foreground text-center font-bold">
            {loading ? 'Creating account...' : 'Sign Up'}
          </Text>
        </TouchableOpacity>
        
        <Link href="/(auth)/login" asChild>
          <TouchableOpacity className="mt-4">
            <Text className="text-center text-muted-foreground">
              Already have an account? Log in
            </Text>
          </TouchableOpacity>
        </Link>
      </View>
    </KeyboardAvoidingView>
  );
}
