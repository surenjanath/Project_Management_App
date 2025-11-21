import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSegments } from 'expo-router';
import { useAuth } from '@/hooks/useAuth';
import SideMenu from './SideMenu';

interface BaseLayoutProps {
  children: React.ReactNode;
}

export default function BaseLayout({ children }: BaseLayoutProps) {
  const { session } = useAuth();
  const segments = useSegments();
  
  // Determine if we should show the side menu
  const showMenu = session && segments[0] !== '(auth)' && segments[0] !== 'company-setup';

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {showMenu && <SideMenu />}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    flex: 1,
    flexDirection: 'row',
  },
}); 