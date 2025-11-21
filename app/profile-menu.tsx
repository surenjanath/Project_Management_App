import React from 'react';
import { View, StyleSheet } from 'react-native';
import ProfileMenu from './components/ProfileMenu';

export default function ProfileMenuScreen() {
  return (
    <View style={styles.container}>
      <ProfileMenu />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
}); 