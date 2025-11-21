import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import { Feather } from '@expo/vector-icons';

interface MenuItem {
  id: string;
  label: string;
  path?: string;
}

const mainMenuItems: MenuItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/(tabs)',
  },
  {
    id: 'projects',
    label: 'Projects',
    path: '/(tabs)/projects',
  },
  {
    id: 'workers',
    label: 'Workers',
    path: '/(tabs)/workers',
  },
  {
    id: 'company',
    label: 'Company',
    path: '/company-profile',
  },
];

export default function SideMenu() {
  const router = useRouter();
  const segments = useSegments();

  const isActive = (path?: string) => {
    if (!path) return false;
    const currentPath = segments.join('/');
    const cleanPath = path.replace('/(tabs)', '');

    if (path === '/(tabs)') {
      return currentPath === '(tabs)' || currentPath === '(tabs)/index';
    }

    return currentPath.includes(cleanPath);
  };

  const renderMenuItem = (item: MenuItem) => {
    const active = isActive(item.path);

    return (
      <TouchableOpacity
        key={item.id}
        style={styles.menuItem}
        onPress={() => {
          if (item.path) {
            router.push(item.path);
          }
        }}
      >
        <View style={styles.verticalTextContainer}>
          <Text style={[
            styles.verticalText,
            active && styles.activeMenuItemText
          ]}>
            {item.label}
          </Text>
          {active && <View style={styles.activeDot} />}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.menuContainer} showsVerticalScrollIndicator={false}>
        {mainMenuItems.map(item => renderMenuItem(item))}
      </ScrollView>
      <TouchableOpacity
        style={styles.settingsButton}
        onPress={() => router.push('/settings')}
      >
        <Feather name="settings" size={18} color="#94A3B8" strokeWidth={1.5} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 40,
    height: '100%',
    backgroundColor: 'transparent',
    paddingVertical: 30,
  },
  menuContainer: {
    flex: 1,
  },
  menuItem: {
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verticalTextContainer: {
    height: 90,
    width: 20,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  verticalText: {
    transform: [{ rotate: '90deg' }],
    width: 90,
    textAlign: 'center',
    fontSize: 12,
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '400',
  },
  activeMenuItemText: {
    color: '#000',
    fontWeight: '500',
  },
  activeDot: {
    position: 'absolute',
    left: -8,
    width: 3,
    height: 3,
    backgroundColor: '#000',
    borderRadius: 1.5,
  },
  settingsButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 'auto',
  },
}); 

