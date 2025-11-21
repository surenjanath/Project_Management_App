import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import { useStore } from '@/lib/store';

export default function InitialScreen() {
  const { session, isLoading } = useAuth();
  const router = useRouter();
  const { currentCompany } = useStore();

  useEffect(() => {
    if (!isLoading) {
      if (session) {
        if (!currentCompany) {
          router.replace('/company-setup');
        } else {
          router.replace('/(tabs)');
        }
      } else {
        router.replace('/sign-in');
      }
    }
  }, [session, isLoading, currentCompany]);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
      <ActivityIndicator size="large" color="#007AFF" />
    </View>
  );
} 