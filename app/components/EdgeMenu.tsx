import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { useRouter, useSegments, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useStore } from '@/lib/store';

const { height } = Dimensions.get('window');

type TabRoute = '/(tabs)' | '/(tabs)/workers' | '/(tabs)/projects' | '/(tabs)/payslips';

const mainMenuItems: { label: string; route: TabRoute }[] = [
  { label: 'Dashboard', route: '/(tabs)' },
  { label: 'Workers', route: '/(tabs)/workers' },
  { label: 'Projects', route: '/(tabs)/projects' },
  { label: 'Payslips', route: '/(tabs)/payslips' },
];

const projectDetailMenuItems = [
  { label: 'Overview', route: 'overview' },
  { label: 'Payslips', route: 'payslips' },
  { label: 'Workers', route: 'workers' },
];

export default function EdgeMenu() {
  const router = useRouter();
  const segments = useSegments();
  const params = useLocalSearchParams();
  const { currentCompany } = useStore();

  const isProjectDetail = segments[0] === 'project' && segments[1] !== undefined;
  const isWorkerDetail = segments[0] === 'worker' && segments[1] !== undefined;
  const projectId = isProjectDetail ? segments[1] : null;
  const currentTab = params.tab as string || 'overview';

  const getIsActive = (route: TabRoute) => {
    const currentPath = segments.join('/');
    if (route === '/(tabs)') {
      return currentPath === '(tabs)' || currentPath === '(tabs)/index';
    }
    return currentPath === route.replace('/(tabs)/', '(tabs)/');
  };

  const handleNavigation = (route: TabRoute) => {
    try {
      if (route === '/(tabs)') {
        router.replace('/(tabs)');
      } else {
        router.replace(route);
      }
    } catch (error) {
      console.error('Navigation error:', error);
    }
  };

  const handleBack = () => {
    if (isProjectDetail) {
      router.replace('/(tabs)/projects');
    } else if (isWorkerDetail) {
      router.replace('/(tabs)/workers');
    } else {
      router.back();
    }
  };

  const handleProjectTab = (tab: string) => {
    if (projectId) {
      router.setParams({ tab });
    }
  };

  const renderMainMenu = () => (
    <>
      <View style={styles.menuContainer}>
        {mainMenuItems.map((item, index) => {
          const isActive = getIsActive(item.route);
          return (
            <TouchableOpacity
              key={index}
              style={styles.menuItem}
              onPress={() => handleNavigation(item.route)}
            >
              <View style={styles.textWrapper}>
                <Text style={[
                  styles.menuText,
                  isActive && styles.activeMenuText,
                ]}>
                  {item.label}
                </Text>
                {isActive && <View style={styles.activeIndicator} />}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
      <TouchableOpacity
        style={styles.settingsButton}
        onPress={() => router.replace('/settings')}
      >
        <Feather name="settings"
          size={16}
          color="#666"
          strokeWidth={1.5}
        />
      </TouchableOpacity>
    </>
  );

  const renderDetailMenu = () => (
    <>
      <View style={styles.menuContainer}>
        {projectDetailMenuItems.map((item, index) => {

          const isActive = currentTab === item.route;
          return (
            <TouchableOpacity
              key={index}
              style={styles.menuItem}
              onPress={() => handleProjectTab(item.route)}
            >
              <View style={styles.textWrapper}>
                <Text style={[
                  styles.menuText,
                  isActive && styles.activeMenuText,
                ]}>
                  {item.label}
                </Text>
                {isActive && <View style={styles.activeIndicator} />}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
      <TouchableOpacity
        style={styles.settingsButton}
        onPress={handleBack}
      >
        <Feather name="arrow-left"
          size={16}
          color="#666"
          strokeWidth={1.5}
        />
      </TouchableOpacity>
    </>
  );

  return (
    <View style={styles.container}>
      {isProjectDetail || isWorkerDetail ? renderDetailMenu() : renderMainMenu()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    top: 20,
    bottom: 20,
    zIndex: 999,
    justifyContent: 'space-between',
  },
  menuContainer: {
    gap: 24,
  },
  menuItem: {
    width: 24,
    height: 90,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  textWrapper: {
    transform: [{ rotate: '90deg' }],
    width: 90,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  menuText: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  activeMenuText: {
    color: '#000',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.8,
  },
  activeIndicator: {
    position: 'absolute',
    right: -20,
    width: 8,
    height: 8,
    backgroundColor: '#000',
    borderRadius: 4,
  },
  settingsButton: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

