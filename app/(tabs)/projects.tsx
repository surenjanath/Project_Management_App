import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useStore } from '../../lib/store';
import { format } from 'date-fns';
import { useRouter } from 'expo-router';
import ProjectModal from '../components/ProjectModal';

const formatDate = (dateString: string) => {
  try {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid Date';
    return format(date, 'MMM d, yyyy');
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Invalid Date';
  }
};

export default function Projects() {
  const { projects, fetchProjects, isLoading } = useStore();
  const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active');
  const [showModal, setShowModal] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchProjects();
  }, []);

  const filteredProjects = projects.filter(project =>
    activeTab === 'active' ? project.status === 'active' : project.status === 'completed'
  );

  const ProjectCard = ({ project }: { project: any }) => {
    return (
      <TouchableOpacity
        style={styles.projectCard}
        onPress={() => router.push(`/project/${project.id}`)}
      >
        <View style={styles.projectHeader}>
          <Text style={styles.projectTitle}>{project.title}</Text>
          <View style={styles.projectMeta}>
            <View style={styles.metaItem}>
              <Feather name="calendar" size={14} color="#94A3B8" strokeWidth={1.5} />
              <Text style={styles.metaText}>
                {formatDate(project.start_date)} - {formatDate(project.due_date)}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Feather name="dollar-sign" size={14} color="#94A3B8" strokeWidth={1.5} />
              <Text style={styles.metaText}>${project.budget.toLocaleString()}</Text>
            </View>
            <View style={styles.metaItem}>
              <Feather name="users" size={14} color="#94A3B8" strokeWidth={1.5} />
              <Text style={styles.metaText}>{project.worker_count || 0} workers</Text>
            </View>
          </View>
        </View>

        <View style={styles.projectProgress}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${project.progress || 0}%` }
              ]}
            />
          </View>
          <Text style={styles.progressText}>{project.progress || 0}% complete</Text>
        </View>

        <View style={styles.projectFooter}>
          <View style={[styles.statusBadge, { backgroundColor: project.status === 'active' ? '#10B981' : '#94A3B8' }]}>
            <Text style={styles.statusText}>
              {project.status.charAt(0).toUpperCase() + project.status.slice(1)}
            </Text>
          </View>
          <Feather name="chevron-right" size={16} color="#94A3B8" strokeWidth={1.5} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Projects</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowModal(true)}
        >
          <Feather name="plus" size={20} color="#fff" strokeWidth={1.5} />
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'active' && styles.activeTab]}
          onPress={() => setActiveTab('active')}
        >
          <Text style={[styles.tabText, activeTab === 'active' && styles.activeTabText]}>
            Active
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'completed' && styles.activeTab]}
          onPress={() => setActiveTab('completed')}
        >
          <Text style={[styles.tabText, activeTab === 'completed' && styles.activeTabText]}>
            Completed
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={fetchProjects} />
        }
      >
        <View style={styles.projectsList}>
          {filteredProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </View>
      </ScrollView>

      <ProjectModal
        isVisible={showModal}
        onClose={() => setShowModal(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
    letterSpacing: 0.5,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#111827',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
  },
  activeTab: {
    backgroundColor: '#F3F4F6',
  },
  tabText: {
    fontSize: 14,
    color: '#94A3B8',
  },
  activeTabText: {
    color: '#111827',
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
  },
  projectsList: {
    paddingHorizontal: 24,
    gap: 12,
  },
  projectCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  projectHeader: {
    marginBottom: 16,
  },
  projectTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  projectMeta: {
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    color: '#94A3B8',
  },
  projectProgress: {
    marginBottom: 16,
  },
  progressBar: {
    height: 2,
    backgroundColor: '#E2E8F0',
    borderRadius: 1,
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#94A3B8',
    borderRadius: 1,
  },
  progressText: {
    fontSize: 12,
    color: '#94A3B8',
  },
  projectFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '500',
  },
}); 

