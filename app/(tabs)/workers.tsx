import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, RefreshControl } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useStore } from '../../lib/store';
import { format } from 'date-fns';
import WorkerModal from '../components/WorkerModal';
import { useRouter } from 'expo-router';

export default function Workers() {
  const { workers, fetchWorkers, isLoading } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | undefined>();
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchWorkers();
  }, []);

  const filteredWorkers = workers.filter(worker =>
    worker.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    worker.role?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchWorkers();
    } catch (error) {
      console.error('Error refreshing workers:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleCreateWorker = () => {
    setSelectedWorkerId(undefined);
    setIsModalVisible(true);
  };

  const handleEditWorker = (id: string) => {
    setSelectedWorkerId(id);
    setIsModalVisible(true);
  };

  const WorkerCard = ({ worker }: { worker: any }) => {
    return (
      <TouchableOpacity
        style={styles.workerCard}
        onPress={() => router.push(`/worker/${worker.id}`)}
      >
        <View style={styles.workerInfo}>
          <View style={styles.avatar}>
            <Feather name="user" size={24} color="#6366F1" />
          </View>
          <View>
            <Text style={styles.workerName}>{worker.name}</Text>
            <Text style={styles.workerRole}>{worker.role || 'Worker'}</Text>
          </View>
        </View>
        <View style={styles.workerDetails}>
          <View style={styles.detailItem}>
            <Feather name="dollar-sign" size={16} color="#10B981" />
            <Text style={styles.detailText}>${worker.daily_wage.toLocaleString()}/day</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Workers</Text>
        <TouchableOpacity style={styles.createButton} onPress={handleCreateWorker}>
          <Feather name="plus" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Feather name="search" size={20} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search workers..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      <ScrollView
        style={styles.workersList}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#6366F1']}
            tintColor="#6366F1"
          />
        }
      >
        {isLoading && <Text style={styles.message}>Loading...</Text>}

        {filteredWorkers.map((worker) => (
          <WorkerCard key={worker.id} worker={worker} />
        ))}
      </ScrollView>

      <WorkerModal
        isVisible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        workerId={selectedWorkerId}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
  },
  createButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    padding: 20,
    backgroundColor: '#fff',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    color: '#111827',
  },
  workersList: {
    flex: 1,
    padding: 20,
  },
  workerCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  workerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  workerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  workerRole: {
    fontSize: 14,
    color: '#94A3B8',
  },
  workerDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    fontSize: 14,
    color: '#10B981',
    marginLeft: 4,
    fontWeight: '500',
  },
  message: {
    textAlign: 'center',
    color: '#94A3B8',
    marginTop: 20,
  },
});

