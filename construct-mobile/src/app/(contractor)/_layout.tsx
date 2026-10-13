import { Tabs, Redirect, useRouter } from 'expo-router';
import { Home, FileText, CheckSquare, Wallet, LogOut } from 'lucide-react-native';
import { View, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useSession } from '../../lib/auth/useSession';
import { useProfile } from '../../lib/auth/useProfile';
import { supabase } from '../../lib/supabase/client';

export default function ContractorLayout() {
  const router = useRouter();
  const { data: session, isLoading: sessionLoading } = useSession();
  const { profile, isLoading: profileLoading } = useProfile();

  if (sessionLoading || profileLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!session || profile?.role !== 'contractor') {
    return <Redirect href="/(auth)/login" />;
  }

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  return (
    <Tabs
      screenOptions={{
        headerRight: () => (
          <TouchableOpacity onPress={handleLogout} className="mr-4 p-2">
            <LogOut size={24} color="#ef4444" />
          </TouchableOpacity>
        ),
        tabBarActiveTintColor: '#3b82f6',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => <Home size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="tenders"
        options={{
          title: 'Browse Tenders',
          headerShown: false,
          tabBarIcon: ({ color }) => <FileText size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="bids"
        options={{
          title: 'My Bids',
          headerShown: false,
          tabBarIcon: ({ color }) => <CheckSquare size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="wallet"
        options={{
          title: 'Wallet',
          headerShown: false,
          tabBarIcon: ({ color }) => <Wallet size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}
