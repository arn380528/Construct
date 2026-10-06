import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { Link, router } from 'expo-router';
import { supabase } from '../../lib/supabase/client';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      router.replace('/');
    }
    setLoading(false);
  }

  return (
    <View className="flex-1 justify-center p-6 bg-background">
      <Text className="text-3xl font-bold mb-6 text-foreground text-center">Construct</Text>
      <View className="gap-4">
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
          onPress={handleLogin}
          disabled={loading}
        >
          <Text className="text-primary-foreground text-center font-bold">
            {loading ? 'Logging in...' : 'Log In'}
          </Text>
        </TouchableOpacity>
        
        <Link href="/(auth)/signup" asChild>
          <TouchableOpacity className="mt-4">
            <Text className="text-center text-muted-foreground">
              Don't have an account? Sign up
            </Text>
          </TouchableOpacity>
        </Link>
      </View>
    </View>
  );
}
