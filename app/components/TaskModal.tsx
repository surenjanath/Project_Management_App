import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { format } from 'date-fns';
import { Feather } from '@expo/vector-icons';
import { useStore } from '../../lib/store';


interface TaskModalProps {
  isVisible: boolean;
  onClose: () => void;
  projectId: string;
  taskId?: string;
}

export default function TaskModal({ isVisible, onClose, projectId, taskId }: TaskModalProps) {
  const { projectTasks, workers, addTask, updateTask } = useStore();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    due_date: new Date().toISOString(),
    status: 'todo' as const,
    assignees: [] as string[],
  });

  useEffect(() => {
    if (taskId) {
      const task = projectTasks.find(t => t.id === taskId);
      if (task) {
        setFormData({
          title: task.title,
          description: task.description || '',
          due_date: task.due_date,
          status: task.status,
          assignees: task.assignees,
        });
      }
    } else {
      setFormData({
        title: '',
        description: '',
        due_date: new Date().toISOString(),
        status: 'todo',
        assignees: [],
      });
    }
  }, [taskId, projectTasks]);

  const handleSubmit = async () => {
    if (!formData.title) {
      alert('Please enter a task title');
      return;
    }

    try {
      const taskData = {
        project_id: projectId,
        title: formData.title,
        description: formData.description,
        due_date: formData.due_date,
        status: formData.status,
        assignees: formData.assignees,
      };

      if (taskId) {
        await updateTask(taskId, taskData);
      } else {
        await addTask(taskData);
      }

      onClose();
    } catch (error) {
      console.error('Error saving task:', error);
      alert('Error saving task. Please try again.');
    }
  };

  const toggleAssignee = (workerId: string) => {
    setFormData(prev => ({
      ...prev,
      assignees: prev.assignees.includes(workerId)
        ? prev.assignees.filter(id => id !== workerId)
        : [...prev.assignees, workerId]
    }));
  };

  const handleDateChange = (text: string) => {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (dateRegex.test(text)) {
      const date = new Date(text);
      if (!isNaN(date.getTime())) {
        setFormData(prev => ({
          ...prev,
          due_date: date.toISOString(),
        }));
      }
    }
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalContainer}
      >
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {taskId ? 'Edit Task' : 'Create Task'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Feather name="x" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.form}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Task Title</Text>
              <TextInput
                style={styles.input}
                value={formData.title}
                onChangeText={(text) => setFormData(prev => ({ ...prev, title: text }))}
                placeholder="Enter task title"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.description}
                onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
                placeholder="Enter task description"
                multiline
                numberOfLines={4}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Due Date (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.input}
                value={format(new Date(formData.due_date), 'yyyy-MM-dd')}
                onChangeText={handleDateChange}
                placeholder="YYYY-MM-DD"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Status</Text>
              <View style={styles.statusButtons}>
                {['todo', 'in-progress', 'completed'].map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusButton,
                      formData.status === status && styles.activeStatusButton,
                    ]}
                    onPress={() => setFormData(prev => ({ ...prev, status: status as any }))}
                  >
                    <Text
                      style={[
                        styles.statusButtonText,
                        formData.status === status && styles.activeStatusButtonText,
                      ]}
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Assignees</Text>
              <View style={styles.assigneesList}>
                {workers.map(worker => (
                  <TouchableOpacity
                    key={worker.id}
                    style={[
                      styles.assigneeItem,
                      formData.assignees.includes(worker.id) && styles.selectedAssignee,
                    ]}
                    onPress={() => toggleAssignee(worker.id)}
                  >
                    <Text
                      style={[
                        styles.assigneeText,
                        formData.assignees.includes(worker.id) && styles.selectedAssigneeText,
                      ]}
                    >
                      {worker.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={onClose}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.submitButton]}
              onPress={handleSubmit}
            >
              <Text style={styles.submitButtonText}>
                {taskId ? 'Update' : 'Create'}
              </Text>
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
    shadowOffset: {
      width: 0,
      height: 4,
    },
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
  closeButton: {
    padding: 8,
  },
  form: {
    flex: 1,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    letterSpacing: -0.2,
  },
  input: {
    backgroundColor: '#F9FAFB',
    padding: 14,
    borderRadius: 12,
    fontSize: 16,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  statusButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  statusButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  activeStatusButton: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
    shadowColor: '#007AFF',
    shadowOpacity: 0.2,
  },
  statusButtonText: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: '#4B5563',
    letterSpacing: -0.2,
  },
  activeStatusButtonText: {
    color: '#fff',
  },
  assigneesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  assigneeItem: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  selectedAssignee: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
    shadowColor: '#007AFF',
    shadowOpacity: 0.2,
  },
  assigneeText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4B5563',
    letterSpacing: -0.2,
  },
  selectedAssigneeText: {
    color: '#fff',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    minWidth: 100,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  submitButton: {
    backgroundColor: '#007AFF',
    shadowColor: '#007AFF',
    shadowOpacity: 0.2,
  },
  cancelButtonText: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: '#4B5563',
    letterSpacing: -0.2,
  },
  submitButtonText: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    letterSpacing: -0.2,
  },
}); 

