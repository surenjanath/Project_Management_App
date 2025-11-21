import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../lib/store';
import { format } from 'date-fns';

export default function Attendance() {
  const { workers, attendanceRecords, fetchWorkers, fetchAttendance, markAttendance, isLoading, error } = useStore();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [overtimeHours, setOvertimeHours] = useState<{ [key: string]: string }>({});
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchWorkers();
    fetchAttendance(selectedDate);
  }, [selectedDate]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        fetchWorkers(),
        fetchAttendance(selectedDate)
      ]);
    } catch (error) {
      console.error('Error refreshing attendance:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const getWorkerAttendance = (workerId: string) => {
    return attendanceRecords.find(record => record.worker_id === workerId);
  };

  const handleMarkAttendance = async (workerId: string, status: 'present' | 'absent' | 'half-day') => {
    try {
      const overtime = overtimeHours[workerId] ? parseFloat(overtimeHours[workerId]) : 0;
      await markAttendance(workerId, selectedDate, status, overtime);
      // Clear overtime hours for this worker
      setOvertimeHours(prev => {
        const newState = { ...prev };
        delete newState[workerId];
        return newState;
      });
    } catch (error) {
      alert('Error marking attendance: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Attendance</Text>
        <View style={styles.dateSelector}>
          <Ionicons name="calendar" size={20} color="#6B7280" />
          <TextInput
            style={styles.dateInput}
            value={selectedDate}
            onChangeText={setSelectedDate}
            placeholder="YYYY-MM-DD"
          />
        </View>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#007AFF']}
            tintColor="#007AFF"
          />
        }
      >
        {isLoading && <Text style={styles.message}>Loading...</Text>}
        {error && <Text style={styles.errorMessage}>{error}</Text>}

        {workers.map(worker => {
          const attendance = getWorkerAttendance(worker.id);
          return (
            <View key={worker.id} style={styles.workerCard}>
              <View style={styles.workerInfo}>
                <Text style={styles.workerName}>{worker.name}</Text>
                <Text style={styles.workerRole}>{worker.role || 'No role specified'}</Text>
              </View>

              <View style={styles.attendanceActions}>
                <TouchableOpacity
                  style={[styles.actionButton, attendance?.status === 'present' && styles.activeButton]}
                  onPress={() => handleMarkAttendance(worker.id, 'present')}
                >
                  <Ionicons name="checkmark" size={20} color={attendance?.status === 'present' ? '#fff' : '#6B7280'} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionButton, attendance?.status === 'half-day' && styles.activeButton]}
                  onPress={() => handleMarkAttendance(worker.id, 'half-day')}
                >
                  <Ionicons name="time" size={20} color={attendance?.status === 'half-day' ? '#fff' : '#6B7280'} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionButton, attendance?.status === 'absent' && styles.activeButton]}
                  onPress={() => handleMarkAttendance(worker.id, 'absent')}
                >
                  <Ionicons name="close" size={20} color={attendance?.status === 'absent' ? '#fff' : '#6B7280'} />
                </TouchableOpacity>
              </View>

              {attendance?.status === 'present' && (
                <View style={styles.overtimeContainer}>
                  <TextInput
                    style={styles.overtimeInput}
                    value={overtimeHours[worker.id] || ''}
                    onChangeText={(text) => setOvertimeHours(prev => ({ ...prev, [worker.id]: text }))}
                    placeholder="Overtime hours"
                    keyboardType="decimal-pad"
                  />
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
  },
  dateInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    color: '#111827',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  workerCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  workerInfo: {
    marginBottom: 12,
  },
  workerName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  workerRole: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  attendanceActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeButton: {
    backgroundColor: '#007AFF',
  },
  overtimeContainer: {
    marginTop: 12,
  },
  overtimeInput: {
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    color: '#111827',
  },
  message: {
    textAlign: 'center',
    padding: 16,
    color: '#6B7280',
  },
  errorMessage: {
    textAlign: 'center',
    padding: 16,
    color: '#DC2626',
  },
});