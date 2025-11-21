import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Modal, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { format } from 'date-fns';
import { Feather } from '@expo/vector-icons';
import { useStore } from '../../lib/store';
import { getDb } from '../../lib/db';

interface ProjectModalProps {
  isVisible: boolean;
  onClose: () => void;
  projectId?: string;
}

export default function ProjectModal({ isVisible, onClose, projectId }: ProjectModalProps) {
  const { workers, addProject, updateProject, assignWorkerToProject, removeWorkerFromProject } = useStore();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    start_date: new Date().toISOString(),
    due_date: new Date().toISOString(),
    priority: 'low' as 'low' | 'medium' | 'high',
    budget: '',
    leader: '',
    selectedWorkers: [] as string[],
  });

  // Load existing project data when editing
  useEffect(() => {
    if (projectId) {
      const project = (useStore.getState().projects || []).find(p => p.id === projectId);
      if (project) {
        setFormData({
          title: project.title,
          description: project.description,
          start_date: project.start_date,
          due_date: project.due_date,
          priority: project.priority as 'low' | 'medium' | 'high',
          budget: project.budget?.toString() || '',
          leader: project.leader || '',
          selectedWorkers: project.assigned_workers || [],
        });
      }
    } else {
      // Reset to defaults when creating new
      setFormData({
        title: '',
        description: '',
        start_date: new Date().toISOString(),
        due_date: new Date().toISOString(),
        priority: 'low',
        budget: '',
        leader: '',
        selectedWorkers: [],
      });
    }
  }, [projectId, isVisible]);

  const toggleWorkerAssignment = (workerId: string) => {
    setFormData(prev => ({
      ...prev,
      selectedWorkers: prev.selectedWorkers.includes(workerId)
        ? prev.selectedWorkers.filter(id => id !== workerId)
        : [...prev.selectedWorkers, workerId],
    }));
  };

  const handleDateChange = (text: string, field: 'start_date' | 'due_date') => {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (dateRegex.test(text)) {
      const date = new Date(text);
      if (!isNaN(date.getTime())) {
        setFormData(prev => ({
          ...prev,
          [field]: date.toISOString(),
        }));
      }
    }
  };

  const handleSubmit = async () => {
    if (!formData.title) {
      alert('Please enter a project title');
      return;
    }
    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        start_date: formData.start_date,
        due_date: formData.due_date,
        priority: formData.priority,
        budget: parseFloat(formData.budget) || 0,
        leader: formData.leader,
      };
      if (projectId) {
        await updateProject(projectId, payload);
        // Update worker assignments
        const db = getDb();
        const current = await db.getAllAsync<{ worker_id: string }>(
          'SELECT worker_id FROM project_workers WHERE project_id = ?',
          [projectId]
        );
        const currentIds = current.map(c => c.worker_id);
        for (const wId of currentIds) {
          if (!formData.selectedWorkers.includes(wId)) {
            await removeWorkerFromProject(projectId, wId);
          }
        }
        for (const wId of formData.selectedWorkers) {
          if (!currentIds.includes(wId)) {
            await assignWorkerToProject(projectId, wId);
          }
        }
      } else {
        const newProject = await addProject(payload);
        for (const wId of formData.selectedWorkers) {
          await assignWorkerToProject(newProject.id, wId);
        }
      }
      onClose();
    } catch (e) {
      console.error(e);
      alert('Error saving project');
    }
  };

  return (
    <Modal visible={isVisible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{projectId ? 'Edit Project' : 'Create Project'}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Feather name="x" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.form}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Project Title</Text>
              <TextInput style={styles.input} value={formData.title} onChangeText={text => setFormData(prev => ({ ...prev, title: text }))} placeholder="Enter project title" />
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput style={[styles.input, styles.textArea]} value={formData.description} onChangeText={text => setFormData(prev => ({ ...prev, description: text }))} placeholder="Enter project description" multiline numberOfLines={4} />
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Start Date (YYYY-MM-DD)</Text>
              <TextInput style={styles.input} value={format(new Date(formData.start_date), 'yyyy-MM-dd')} onChangeText={text => handleDateChange(text, 'start_date')} placeholder="YYYY-MM-DD" />
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Due Date (YYYY-MM-DD)</Text>
              <TextInput style={styles.input} value={format(new Date(formData.due_date), 'yyyy-MM-dd')} onChangeText={text => handleDateChange(text, 'due_date')} placeholder="YYYY-MM-DD" />
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Priority</Text>
              <View style={styles.priorityButtons}>
                {['low', 'medium', 'high'].map(p => (
                  <TouchableOpacity key={p} style={[styles.priorityButton, formData.priority === p && styles.priorityButtonActive]} onPress={() => setFormData(prev => ({ ...prev, priority: p as any }))}>
                    <Text style={[styles.priorityButtonText, formData.priority === p && styles.priorityButtonTextActive]}>{p.charAt(0).toUpperCase() + p.slice(1)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Budget</Text>
              <TextInput style={styles.input} value={formData.budget} onChangeText={text => setFormData(prev => ({ ...prev, budget: text }))} placeholder="Enter project budget" keyboardType="numeric" />
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Project Leader</Text>
              <TextInput style={styles.input} value={formData.leader} onChangeText={text => setFormData(prev => ({ ...prev, leader: text }))} placeholder="Enter project leader name" />
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Assigned Workers</Text>
              <View style={styles.workersList}>
                {workers.map(worker => (
                  <TouchableOpacity key={worker.id} style={[styles.workerItem, formData.selectedWorkers.includes(worker.id) && styles.selectedWorker]} onPress={() => toggleWorkerAssignment(worker.id)}>
                    <Text style={[styles.workerText, formData.selectedWorkers.includes(worker.id) && styles.selectedWorkerText]}>{worker.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>
          <View style={styles.modalFooter}>
            <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.submitButton]} onPress={handleSubmit}>
              <Text style={styles.submitButtonText}>{projectId ? 'Update' : 'Create'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    height: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.5,
  },
  closeButton: { padding: 8 },
  form: { flex: 1 },
  formGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8, letterSpacing: -0.2 },
  input: { backgroundColor: '#F9FAFB', padding: 14, borderRadius: 12, fontSize: 16, color: '#111827', borderWidth: 1, borderColor: '#E5E7EB', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  textArea: { height: 100, textAlignVertical: 'top' },
  priorityButtons: { flexDirection: 'row', gap: 10 },
  priorityButton: { flex: 1, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: '#E5E7EB', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  priorityButtonActive: { backgroundColor: '#007AFF', borderColor: '#007AFF', shadowColor: '#007AFF', shadowOpacity: 0.2 },
  priorityButtonText: { textAlign: 'center', fontSize: 14, fontWeight: '600', color: '#4B5563', letterSpacing: -0.2 },
  priorityButtonTextActive: { color: '#fff' },
  workersList: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  workerItem: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: '#E5E7EB', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  selectedWorker: { backgroundColor: '#007AFF', borderColor: '#007AFF', shadowColor: '#007AFF', shadowOpacity: 0.2 },
  workerText: { fontSize: 14, fontWeight: '500', color: '#4B5563', letterSpacing: -0.2 },
  selectedWorkerText: { color: '#fff' },
  modalFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 20, paddingTop: 20, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  button: { paddingVertical: 12, paddingHorizontal: 24, borderRadius: 12, minWidth: 100, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  cancelButton: { backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: '#E5E7EB' },
  submitButton: { backgroundColor: '#007AFF', shadowColor: '#007AFF', shadowOpacity: 0.2 },
  cancelButtonText: { textAlign: 'center', fontSize: 14, fontWeight: '600', color: '#4B5563', letterSpacing: -0.2 },
  submitButtonText: { textAlign: 'center', fontSize: 14, fontWeight: '600', color: '#fff', letterSpacing: -0.2 },
});

