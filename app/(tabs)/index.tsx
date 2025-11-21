import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useStore } from '../../lib/store';
import { useRouter } from 'expo-router';
import { format } from 'date-fns';

export default function Dashboard() {
  const { workers, attendanceRecords, projects } = useStore();
  const router = useRouter();

  // Calculate stats
  const presentCount = attendanceRecords.filter(record => record.status === 'present').length;
  const totalWorkers = workers.length;
  const attendanceRate = totalWorkers > 0 ? (presentCount / totalWorkers * 100).toFixed(0) : 0;
  const today = new Date();

  // Sample tasks data
  const tasks = [
    { id: 1, title: 'Site Safety Inspection', time: '09:00 AM', status: 'pending' },
    { id: 2, title: 'Material Delivery', time: '11:30 AM', status: 'completed' },
    { id: 3, title: 'Progress Meeting', time: '02:00 PM', status: 'pending' },
  ];

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Dashboard</Text>
          <Text style={styles.date}>{format(today, 'EEEE, MMMM d')}</Text>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <TouchableOpacity
            style={styles.statsCard}
            onPress={() => router.push('/(tabs)/workers')}
          >
            <View style={styles.statsContent}>
              <Text style={styles.statsValue}>{totalWorkers}</Text>
              <Text style={styles.statsLabel}>Total Workers</Text>
              <Text style={styles.statsSubLabel}>{presentCount} present today</Text>
            </View>
            <Feather name="users" size={20} color="#94A3B8" strokeWidth={1.5} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statsCard}
            onPress={() => router.push('/(tabs)/projects')}
          >
            <View style={styles.statsContent}>
              <Text style={styles.statsValue}>{projects.length}</Text>
              <Text style={styles.statsLabel}>Active Projects</Text>
              <Text style={styles.statsSubLabel}>{projects.filter(p => p.progress > 0).length} in progress</Text>
            </View>
            <Feather name="briefcase" size={20} color="#94A3B8" strokeWidth={1.5} />
          </TouchableOpacity>

          <View style={styles.statsCard}>
            <View style={styles.statsContent}>
              <Text style={styles.statsValue}>{attendanceRate}%</Text>
              <Text style={styles.statsLabel}>Attendance Rate</Text>
              <Text style={styles.statsSubLabel}>Today's average</Text>
            </View>
            <Feather name="users" size={20} color="#94A3B8" strokeWidth={1.5} />
          </View>
        </View>

        {/* Today's Schedule */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Today's Schedule</Text>
            <TouchableOpacity
              style={styles.viewAllButton}
              onPress={() => router.push('/(tabs)/schedule')}
            >
              <Text style={styles.viewAllText}>View all</Text>
              <Feather name="chevron-right" size={16} color="#94A3B8" strokeWidth={1.5} />
            </TouchableOpacity>
          </View>

          {tasks.map((task) => (
            <View key={task.id} style={styles.taskCard}>
              <View style={styles.taskContent}>
                <View style={styles.taskIcon}>
                  {task.status === 'completed' ? (
                    <Feather name="check-circle" size={16} color="#10B981" strokeWidth={1.5} />
                  ) : (
                    <Feather name="alert-circle" size={16} color="#F59E0B" strokeWidth={1.5} />
                  )}
                </View>
                <View style={styles.taskInfo}>
                  <Text style={styles.taskTitle}>{task.title}</Text>
                  <View style={styles.taskTime}>
                    <Feather name="clock" size={12} color="#94A3B8" strokeWidth={1.5} />
                    <Text style={styles.timeText}>{task.time}</Text>
                  </View>
                </View>
              </View>
            </View>
          ))}
        </View>

        {/* Recent Projects */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Projects</Text>
            <TouchableOpacity
              style={styles.viewAllButton}
              onPress={() => router.push('/(tabs)/projects')}
            >
              <Text style={styles.viewAllText}>View all</Text>
              <Feather name="chevron-right" size={16} color="#94A3B8" strokeWidth={1.5} />
            </TouchableOpacity>
          </View>

          {projects.slice(0, 3).map((project) => (
            <TouchableOpacity
              key={project.id}
              style={styles.projectCard}
              onPress={() => router.push(`/project/${project.id}`)}
            >
              <View style={styles.projectHeader}>
                <View>
                  <Text style={styles.projectTitle}>{project.title}</Text>
                  <Text style={styles.projectDesc}>{project.worker_count || 0} workers assigned</Text>
                </View>
                <Text style={styles.projectProgressText}>{project.progress || 0}%</Text>
              </View>
              <View style={styles.projectProgress}>
                <View
                  style={[
                    styles.progressBar,
                    { width: `${project.progress || 0}%` }
                  ]}
                />
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  date: {
    fontSize: 14,
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    padding: 24,
    paddingTop: 0,
  },
  statsCard: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statsContent: {
    flex: 1,
  },
  statsValue: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  statsLabel: {
    fontSize: 13,
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  statsSubLabel: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  section: {
    paddingHorizontal: 24,
    marginTop: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    letterSpacing: 0.5,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 13,
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  taskCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  taskContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  taskIcon: {
    marginRight: 12,
  },
  taskInfo: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 4,
  },
  taskTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    fontSize: 12,
    color: '#94A3B8',
  },
  projectCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  projectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  projectTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 4,
  },
  projectDesc: {
    fontSize: 13,
    color: '#94A3B8',
    marginBottom: 12,
  },
  projectProgressText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#94A3B8',
  },
  projectProgress: {
    height: 2,
    backgroundColor: '#E2E8F0',
    borderRadius: 1,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#94A3B8',
    borderRadius: 1,
  },
});

