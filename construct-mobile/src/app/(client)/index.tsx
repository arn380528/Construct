import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { FileText, PlusCircle, Wallet, History, MessageSquare } from 'lucide-react-native';
import { useProfile } from '../../lib/auth/useProfile';

export default function ClientDashboard() {
  const router = useRouter();
  const { profile } = useProfile();

  return (
    <ScrollView className="flex-1 bg-gray-50">
      <View className="p-6">
        <View className="mb-8 mt-2">
          <Text className="text-3xl font-bold text-gray-900">
            Welcome back,
          </Text>
          <Text className="text-xl text-gray-600 mt-1">
            {profile?.full_name || 'Client'}
          </Text>
        </View>

        <Text className="text-lg font-semibold text-gray-800 mb-4">Quick Actions</Text>
        
        <View className="flex-row flex-wrap justify-between">
          <TouchableOpacity 
            onPress={() => router.push('/(client)/tenders')}
            className="bg-white p-4 rounded-2xl w-[48%] mb-4 shadow-sm border border-gray-100 items-center"
          >
            <View className="bg-blue-50 p-4 rounded-full mb-3">
              <FileText size={32} color="#3b82f6" />
            </View>
            <Text className="font-semibold text-gray-800 text-center">My Tenders</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={() => router.push('/(client)/tenders/new')}
            className="bg-white p-4 rounded-2xl w-[48%] mb-4 shadow-sm border border-gray-100 items-center"
          >
            <View className="bg-green-50 p-4 rounded-full mb-3">
              <PlusCircle size={32} color="#22c55e" />
            </View>
            <Text className="font-semibold text-gray-800 text-center">Post Tender</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={() => router.push('/(client)/wallet')}
            className="bg-white p-4 rounded-2xl w-[48%] mb-4 shadow-sm border border-gray-100 items-center"
          >
            <View className="bg-purple-50 p-4 rounded-full mb-3">
              <Wallet size={32} color="#a855f7" />
            </View>
            <Text className="font-semibold text-gray-800 text-center">Wallet</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={() => {}}
            className="bg-white p-4 rounded-2xl w-[48%] mb-4 shadow-sm border border-gray-100 items-center opacity-70"
          >
            <View className="bg-orange-50 p-4 rounded-full mb-3">
              <History size={32} color="#f97316" />
            </View>
            <Text className="font-semibold text-gray-800 text-center">Transactions</Text>
            <Text className="text-xs text-gray-400 mt-1">Coming Soon</Text>
          </TouchableOpacity>
        </View>

        <Text className="text-lg font-semibold text-gray-800 mb-4 mt-4">Recent Activity</Text>
        <View className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 items-center justify-center">
          <MessageSquare size={48} color="#cbd5e1" className="mb-4" />
          <Text className="text-gray-500 text-center">No recent activity to show.</Text>
          <Text className="text-sm text-gray-400 text-center mt-2">Post a new tender to get started!</Text>
        </View>
      </View>
    </ScrollView>
  );
}
