import { Tabs, Redirect, useRouter } from 'expo-router';
import { Users, ShieldAlert, CheckCircle, Home, LogOut } from 'lucide-react-native';
import { View, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useSession } from '../../lib/auth/useSession';
import { useProfile } from '../../lib/auth/useProfile';
import { supabase } from '../../lib/supabase/client';

export default function AdminLayout() {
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

  if (!session || profile?.role !== 'admin') {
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
        name="users"
        options={{
          title: 'Users',
          tabBarIcon: ({ color }) => <Users size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="verifications"
        options={{
          title: 'Verifications',
          tabBarIcon: ({ color }) => <CheckCircle size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="disputes"
        options={{
          title: 'Disputes',
          tabBarIcon: ({ color }) => <ShieldAlert size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}
