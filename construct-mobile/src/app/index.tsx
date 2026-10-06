import { Redirect } from 'expo-router';
import { useSession } from '../lib/auth/useSession';
import { useProfile } from '../lib/auth/useProfile';
import { ActivityIndicator, View } from 'react-native';

export default function Index() {
  const { data: session, isLoading: sessionLoading } = useSession();
  const { data: profile, isLoading: profileLoading } = useProfile();

  if (sessionLoading || profileLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }

  if (profile?.role === 'client') {
    return <Redirect href="/(client)" />;
  }

  if (profile?.role === 'contractor') {
    return <Redirect href="/(contractor)" />;
  }

  if (profile?.role === 'admin') {
    return <Redirect href="/(admin)" />;
  }

  return <Redirect href="/(auth)/login" />;
}
