import { useState, useEffect } from 'react';
import { View, Text, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { supabase } from '../../lib/supabase/client';

export default function AdminUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setIsLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    
    setUsers(data || []);
    setIsLoading(false);
  };

  if (isLoading && users.length === 0) return <View className="flex-1 justify-center items-center"><ActivityIndicator size="large" /></View>;

  return (
    <View className="flex-1 bg-background p-4">
      <Text className="text-2xl font-bold text-foreground mb-6">Users</Text>
      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        refreshing={isLoading}
        onRefresh={fetchUsers}
        renderItem={({ item }) => (
          <View className="bg-card p-4 rounded-xl shadow-sm mb-4">
            <Text className="text-lg font-bold text-foreground">{item.full_name}</Text>
            <Text className="text-muted-foreground">{item.role}</Text>
            {item.company_name && <Text className="text-muted-foreground mt-1">{item.company_name}</Text>}
            <View className="flex-row items-center mt-2">
              <Text className="text-sm font-semibold text-foreground">Status: </Text>
              <Text className={`text-sm font-bold ${item.verification_status === 'approved' ? 'text-green-500' : 'text-yellow-500'}`}>
                {item.verification_status?.toUpperCase()}
              </Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}
