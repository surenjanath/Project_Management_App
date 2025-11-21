import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ 
      headerShown: false,
      tabBarStyle: { display: 'none' }
    }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="workers" />
      <Tabs.Screen name="attendance" />
      <Tabs.Screen name="payslips" />
      <Tabs.Screen name="projects" />
    </Tabs>
  );
} 