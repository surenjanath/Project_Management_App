import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Modal, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useStore } from '../../lib/store';
import { getDb } from '../../lib/db';

interface WorkerModalProps {
  isVisible: boolean;
  onClose: () => void;
  workerId?: string;
}

export default function WorkerModal({ isVisible, onClose, workerId }: WorkerModalProps) {
  const { workers, projects, addWorker, updateWorker, assignWorkerToProject, removeWorkerFromProject } = useStore();

  const [formData, setFormData] = useState({
    name: '',
    contact_number: '',
    role: '',
    employment_start_date: new Date().toISOString().split('T')[0],
    daily_wage: '',
    status: 'active' as const,
    selected_projects: [] as string[],
  });

  const [isLoading, setIsLoading] = useState(false);

  // Populate form when editing an existing worker
  useEffect(() => {
    if (isVisible && workerId) {
      const worker = workers.find(w => w.id === workerId);
      if (worker) {
        setFormData({
          name: worker.name,
          contact_number: worker.contact_number || '',
          role: worker.role || '',
          employment_start_date: worker.employment_start_date,
          daily_wage: worker.daily_wage?.toString() || '',
          status: worker.status as 'active' | 'inactive',
          selected_projects: worker.assigned_projects || [],
        });
      }
    } else if (isVisible && !workerId) {
      // Reset for new worker
      setFormData({
        name: '',
        contact_number: '',
        role: '',
        employment_start_date: new Date().toISOString().split('T')[0],
        daily_wage: '',
        status: 'active',
        selected_projects: [],
      });
    }
  }, [isVisible, workerId, workers]);

  const toggleProjectAssignment = (projectId: string) => {
    setFormData(prev => ({
      ...prev,
      selected_projects: prev.selected_projects.includes(projectId)
        ? prev.selected_projects.filter(id => id !== projectId)
        : [...prev.selected_projects, projectId],
    }));
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.daily_wage) {
      alert('Please fill in required fields');
      return;
    }
    setIsLoading(true);
    try {
      const workerData = {
        name: formData.name,
        contact_number: formData.contact_number,
        role: formData.role,
        employment_start_date: formData.employment_start_date,
        daily_wage: parseFloat(formData.daily_wage),
        status: formData.status,
      };

      if (workerId) {
        await updateWorker(workerId, workerData);
        // Update project assignments
        const db = getDb();
        const current = await db.getAllAsync<{ project_id: string }>(
          'SELECT project_id FROM project_workers WHERE worker_id = ?',
          [workerId]
        );
        const currentIds = current.map(c => c.project_id);
        // Remove unselected
        for (const pid of currentIds) {
          if (!formData.selected_projects.includes(pid)) {
            await removeWorkerFromProject(pid, workerId);
          }
        }
        // Add new
        for (const pid of formData.selected_projects) {
          if (!currentIds.includes(pid)) {
            await assignWorkerToProject(pid, workerId);
          }
        }
      } else {
        const newWorker = await addWorker(workerData);
        for (const pid of formData.selected_projects) {
          await assignWorkerToProject(pid, newWorker.id);
        }
      }
      onClose();
    } catch (e) {
      console.error(e);
      alert('Error saving worker');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal visible={isVisible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{workerId ? 'Edit Worker' : 'Add New Worker'}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Feather name="x" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Name</Text>
              <TextInput style={styles.input} value={formData.name} onChangeText={t => setFormData(p => ({ ...p, name: t }))} placeholder="Enter worker name" />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Contact Number</Text>
              <TextInput style={styles.input} value={formData.contact_number} onChangeText={t => setFormData(p => ({ ...p, contact_number: t }))} placeholder="Enter contact number" keyboardType="phone-pad" />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Role</Text>
              <TextInput style={styles.input} value={formData.role} onChangeText={t => setFormData(p => ({ ...p, role: t }))} placeholder="Enter role" />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Employment Start Date</Text>
              <TextInput style={styles.input} value={formData.employment_start_date} onChangeText={t => setFormData(p => ({ ...p, employment_start_date: t }))} placeholder="YYYY-MM-DD" />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Daily Wage</Text>
              <TextInput style={styles.input} value={formData.daily_wage} onChangeText={t => setFormData(p => ({ ...p, daily_wage: t }))} placeholder="Enter daily wage" keyboardType="decimal-pad" />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Assign to Projects</Text>
              <View style={styles.projectsList}>
                {projects.map(project => (
                  <TouchableOpacity key={project.id} style={[styles.projectItem, formData.selected_projects.includes(project.id) && styles.selectedProject]} onPress={() => toggleProjectAssignment(project.id)}>
                    <Text style={[styles.projectText, formData.selected_projects.includes(project.id) && styles.selectedProjectText]}>{project.title}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>
          <View style={styles.modalFooter}>
            <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={onClose} disabled={isLoading}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.submitButton]} onPress={handleSubmit} disabled={isLoading}>
              <Text style={styles.submitButtonText}>{isLoading ? 'Saving...' : (workerId ? 'Update' : 'Add')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)' },
  modalContent: { width: '90%', maxWidth: 400, backgroundColor: '#fff', borderRadius: 20, padding: 24, height: '85%', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 8 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  modalTitle: { fontSize: 22, fontWeight: '700', color: '#111827', letterSpacing: -0.5 },
  closeButton: { padding: 8 },
  form: { flex: 1 },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8, letterSpacing: -0.2 },
  input: { backgroundColor: '#F9FAFB', padding: 14, borderRadius: 12, fontSize: 16, color: '#111827', borderWidth: 1, borderColor: '#E5E7EB', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  projectsList: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  projectItem: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: '#E5E7EB', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  selectedProject: { backgroundColor: '#007AFF', borderColor: '#007AFF', shadowColor: '#007AFF', shadowOpacity: 0.2 },
  projectText: { fontSize: 14, fontWeight: '500', color: '#4B5563', letterSpacing: -0.2 },
  selectedProjectText: { color: '#fff' },
  modalFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 20, paddingTop: 20, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  button: { paddingVertical: 12, paddingHorizontal: 24, borderRadius: 12, minWidth: 100, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  cancelButton: { backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: '#E5E7EB' },
  submitButton: { backgroundColor: '#007AFF', shadowColor: '#007AFF', shadowOpacity: 0.2 },
  cancelButtonText: { textAlign: 'center', fontSize: 14, fontWeight: '600', color: '#4B5563', letterSpacing: -0.2 },
  submitButtonText: { textAlign: 'center', fontSize: 14, fontWeight: '600', color: '#fff', letterSpacing: -0.2 },
});

