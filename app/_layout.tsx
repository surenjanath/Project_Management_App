import { Stack, Slot, useRouter, useSegments } from 'expo-router';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';

import { useAuth } from '@/hooks/useAuth';
import NetInfo from '@react-native-community/netinfo';
import { View, ActivityIndicator } from 'react-native';
import BaseLayout from './components/BaseLayout';

import { initDatabase } from '@/lib/db';

export default function RootLayout() {
  const { session, isLoading, checkStoredSession } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const { currentCompany, fetchCompany, isOnline, checkConnection } = useStore();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    initDatabase();
    checkStoredSession();
    fetchCompany();

    const unsubscribe = NetInfo.addEventListener(state => {
      checkConnection();
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isLoading && router) {
      setIsReady(true);
    }
  }, [isLoading, router]);

  useEffect(() => {
    if (isReady && !isLoading) {
      const inAuthGroup = segments[0] === '(auth)';
      const inCompanySetup = segments[0] === 'company-setup';
      const inTabs = segments[0] === '(tabs)';
      const isDetailPage = segments[0] === 'project' || segments[0] === 'worker';

      if (session) {
        // If user is signed in, check company setup
        const { currentCompany } = useStore.getState();
        if (!currentCompany && !inCompanySetup) {
          router.replace('/company-setup');
        } else if (currentCompany && !inTabs && !inCompanySetup && !isDetailPage && !(segments as string[]).includes('project') && !(segments as string[]).includes('worker')) {
          router.replace('/(tabs)');
        }
      } else if (!inAuthGroup) {
        // If not signed in and not in auth group, go to sign in
        router.replace('/sign-in');
      }
    }
  }, [session, segments, isLoading, isReady]);

  // Show loading screen while checking auth state or during initial load
  if (isLoading || !isReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <BaseLayout>
      <Stack screenOptions={{
        headerShown: false,
        animation: 'none'
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="company-setup" options={{ headerShown: false }} />
        <Stack.Screen name="worker/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="project/[id]" options={{ headerShown: false }} />
        <Stack.Screen
          name="profile-menu"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
            headerShown: false
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
            headerShown: false
          }}
        />
        <Stack.Screen
          name="components/ProjectModal"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
            headerShown: false
          }}
        />
        <Stack.Screen name="+not-found" options={{ headerShown: false }} />
      </Stack>
    </BaseLayout>
  );
}