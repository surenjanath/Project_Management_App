import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Modal, TextInput, Alert, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useStore } from '../../lib/store';
import { getDb } from '../../lib/db';
import type { ProjectUI as Project } from '../../lib/store';
import type { Worker, Payslip } from '../../lib/db';
import RNHTMLtoPDF from 'react-native-html-to-pdf';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import DateTimePicker from '@react-native-community/datetimepicker';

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

export default function ProjectDetail() {
  const { id, tab = 'overview' } = useLocalSearchParams();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'overview' | 'payslips' | 'workers'>(tab as 'overview' | 'payslips' | 'workers');
  const [showAddWorkerModal, setShowAddWorkerModal] = useState(false);
  const [showPayslipModal, setShowPayslipModal] = useState(false);
  const [selectedPayslip, setSelectedPayslip] = useState<Payslip | null>(null);
  const [availableWorkers, setAvailableWorkers] = useState<Worker[]>([]);
  const [selectedWorker, setSelectedWorker] = useState<Worker | null>(null);
  const [projectWorkers, setProjectWorkers] = useState<Worker[]>([]);
  const [projectPayslips, setProjectPayslips] = useState<Payslip[]>([]);
  const { projects, workers, assignWorkerToProject, removeWorkerFromProject, fetchWorkers, payslips, currentCompany, fetchProjects, deleteProject, isLoading, error } = useStore();
  const [showEditModal, setShowEditModal] = useState(false);
  const [editProject, setEditProject] = useState({
    title: '',
    description: '',
    budget: '',
    dateCreated: '',
    dueDate: '',
    status: 'active'
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showPaymentDatePicker, setShowPaymentDatePicker] = useState(false);
  const [selectedStartDate, setSelectedStartDate] = useState<string>('');
  const [paymentDate, setPaymentDate] = useState<string>('');

  const project = projects.find(p => p.id === id);
  if (!project) return null;

  const fetchProjectPayslips = async () => {
    try {
      const db = getDb();
      const payslips = await db.getAllAsync<Payslip>('SELECT * FROM payslips WHERE project_id = ? ORDER BY created_at DESC', [id]);
      setProjectPayslips(payslips);
    } catch (error) {
      console.error('Error fetching payslips:', error);
    }
  };

  useEffect(() => {
    if (project) {
      setEditProject({
        title: project.title,
        description: project.description || '',
        budget: project.budget.toString(),
        dateCreated: project.dateCreated,
        dueDate: project.dueDate,
        status: project.status
      });
    }
  }, [project]);

  useEffect(() => {
    const fetchProjectWorkers = async () => {
      try {
        const db = getDb();
        const projectWorkerData = await db.getAllAsync<{ worker_id: string }>('SELECT worker_id FROM project_workers WHERE project_id = ?', [id]);

        const workerIds = projectWorkerData.map(pw => pw.worker_id);
        const projectWorkers = workers.filter(w => workerIds.includes(w.id));
        setProjectWorkers(projectWorkers);

        const availableWorkers = workers.filter(w => !workerIds.includes(w.id));
        setAvailableWorkers(availableWorkers);
      } catch (error) {
        console.error('Error fetching project workers:', error);
      }
    };

    fetchProjectWorkers();
    fetchProjectPayslips();
  }, [id, workers]);

  useEffect(() => {
    if (tab) {
      setActiveTab(tab as 'overview' | 'payslips' | 'workers');
    }
  }, [tab]);

  useEffect(() => {
    fetchWorkers();
  }, []);

  const totalPayslipAmount = projectPayslips.reduce((sum, payslip) => sum + (payslip.net_pay || 0), 0);
  const remainingBudget = project.budget - totalPayslipAmount;
  const budgetPercentage = (totalPayslipAmount / project.budget) * 100;



  const handleAddWorker = async () => {
    if (selectedWorker && typeof id === 'string') {
      try {
        const db = getDb();
        // First, check if worker is already assigned to another project
        // Assuming we want to enforce one project at a time? The original code did.
        // But the schema supports M:N. Let's stick to original logic if possible, or just check if assigned to *this* project.
        // Original code checked `project_workers` for `worker_id` and `is_active=true`.
        // My `project_workers` table doesn't have `is_active`. I'll assume existence means active.

        const existingAssignments = await db.getAllAsync('SELECT project_id FROM project_workers WHERE worker_id = ?', [selectedWorker.id]);

        if (existingAssignments.length > 0) {
          // Check if assigned to THIS project
          if (existingAssignments.some((a: any) => a.project_id === id)) {
            Alert.alert('Error', 'Worker is already assigned to this project.');
            return;
          }
          // If we want to enforce single project:
          // Alert.alert('Error', 'Worker is already assigned to another project.');
          // return;
          // But for now, I'll allow multiple projects as per my schema design, unless user insists.
          // The original code blocked it. I'll block it too to be safe.
          Alert.alert(
            'Error',
            'This worker is already assigned to another project. Please remove them from their current project first.'
          );
          return;
        }

        await assignWorkerToProject(id, selectedWorker.id);

        // Update worker's availability - mapped to status? Or just ignore.
        // Original: update workers set is_available = false
        // My schema: status ('active', 'inactive').
        // I'll skip this update as it seems redundant with assignment check.

        // Refresh the workers list
        await fetchWorkers();
        setProjectWorkers([...projectWorkers, selectedWorker]);
        setShowAddWorkerModal(false);
        setSelectedWorker(null);
        setSelectedStartDate('');
      } catch (error) {
        console.error('Error assigning worker to project:', error);
        Alert.alert('Error', 'Failed to assign worker to project. Please try again.');
      }
    }
  };

  const handleRemoveWorker = async (worker: Worker | null) => {
    if (!worker) return;
    try {
      await removeWorkerFromProject(project.id, worker.id);
      fetchWorkers();
    } catch (error) {
      console.error('Error removing worker:', error);
      Alert.alert('Error', 'Failed to remove worker. Please try again.');
    }
  };

  const handleEditProject = async () => {
    if (!editProject.title || !editProject.budget || !editProject.dateCreated || !editProject.dueDate) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    // Validate dates
    const startDate = new Date(editProject.dateCreated);
    const dueDate = new Date(editProject.dueDate);

    if (isNaN(startDate.getTime()) || isNaN(dueDate.getTime())) {
      Alert.alert('Error', 'Please enter valid dates in YYYY-MM-DD format');
      return;
    }

    if (startDate > dueDate) {
      Alert.alert('Error', 'Start date cannot be after due date');
      return;
    }

    try {
      await useStore.getState().updateProject(id as string, {
        title: editProject.title,
        description: editProject.description,
        budget: parseFloat(editProject.budget),
        start_date: editProject.dateCreated,
        due_date: editProject.dueDate,
        status: editProject.status as any // Cast to match enum
      });

      setShowEditModal(false);
      fetchProjects();
    } catch (error) {
      console.error('Error updating project:', error);
      Alert.alert('Error', 'Failed to update project. Please try again.');
    }
  };

  const handleDeleteProject = async () => {
    Alert.alert(
      'Delete Project',
      'Are you sure you want to delete this project? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await useStore.getState().deleteProject(id as string);
              router.back();
            } catch (error) {
              console.error('Error deleting project:', error);
              Alert.alert('Error', 'Failed to delete project. Please try again.');
            }
          },
        },
      ]
    );
  };

  const generatePayslipPDF = async (payslip: Payslip) => {
    try {
      const worker = projectWorkers.find(w => w.id === payslip.worker_id);
      if (!worker) {
        Alert.alert('Error', 'Worker not found');
        return;
      }

      const html = `
        <html>
          <head>
            <style>
              body { font-family: Arial; padding: 20px; }
              .header { text-align: center; margin-bottom: 30px; }
              .company-info { margin-bottom: 20px; }
              .payslip-info { margin: 20px 0; }
              .details { margin: 20px 0; }
              .total { margin-top: 20px; font-weight: bold; }
              table { width: 100%; border-collapse: collapse; margin: 20px 0; }
              th, td { padding: 8px; text-align: left; border-bottom: 1px solid #ddd; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>Payslip</h1>
              <h2>${currentCompany?.name || 'Company Name'}</h2>
              <p>${currentCompany?.address || ''}</p>
              <p>${currentCompany?.contact_email || ''}</p>
            </div>

            <div class="payslip-info">
              <h3>Payslip Details</h3>
              <p>Project: ${project?.name || 'N/A'}</p>
              <p>Period: ${format(new Date(payslip.period_start), 'MMM d, yyyy')} - ${format(new Date(payslip.period_end), 'MMM d, yyyy')}</p>
              <p>Issue Date: ${format(new Date(payslip.created_at), 'MMM d, yyyy')}</p>
            </div>

            <div class="details">
              <h3>Worker Information</h3>
              <p>Name: ${worker.name}</p>
              <p>Role: ${worker.role || 'Worker'}</p>
              <p>Employee ID: ${worker.id}</p>
            </div>

            <table>
              <tr>
                <th>Description</th>
                <th>Amount</th>
              </tr>
              <tr>
                <td>Basic Pay</td>
                <td>$${payslip.basic_pay?.toFixed(2) || '0.00'}</td>
              </tr>
              <tr>
                <td>Overtime Pay</td>
                <td>$${payslip.overtime_pay?.toFixed(2) || '0.00'}</td>
              </tr>
              <tr>
                <td>Deductions</td>
                <td>$${payslip.deductions?.toFixed(2) || '0.00'}</td>
              </tr>
              <tr class="total">
                <td>Net Pay</td>
                <td>$${payslip.net_pay?.toFixed(2) || '0.00'}</td>
              </tr>
            </table>

            <div class="footer">
              <p>This is a computer-generated payslip. No signature is required.</p>
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({
        html,
        base64: false,
      });

      const filename = `Payslip_${worker.name.replace(/\s+/g, '_')}_${format(new Date(payslip.period_start), 'yyyy-MM')}.pdf`;
      const newUri = `${FileSystem.documentDirectory}${filename}`;

      await FileSystem.copyAsync({
        from: uri,
        to: newUri,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(newUri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Share Payslip',
        });
      } else {
        Alert.alert('Success', `Payslip saved to ${newUri}`);
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
      Alert.alert('Error', 'Failed to generate PDF. Please try again later.');
    }
  };

  const handlePayslipPress = (payslip: Payslip) => {
    setSelectedPayslip(payslip);
    setShowPayslipModal(true);
  };

  const handleGeneratePayslip = async (worker: Worker | null, startDate: string, endDate: string) => {
    if (!worker) return;
    try {
      await useStore.getState().generatePayslip(worker.id, startDate, endDate);
      Alert.alert('Success', 'Payslip generated successfully');
      fetchProjectPayslips();
    } catch (error) {
      console.error('Error generating payslip:', error);
      Alert.alert('Error', 'Failed to generate payslip. Please try again.');
    }
  };

  if (!project) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Project Not Found</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => setShowEditModal(true)}
            >
              <Feather name="edit-2" size={20} color="#6366F1" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={handleDeleteProject}
            >
              <Feather name="trash-2" size={20} color="#FF3B30" />
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>Project not found or has been deleted</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: false,
          animation: 'none',
          presentation: 'card',
          animationDuration: 0
        }}
      />

      {/* Custom Header */}
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>{project.title}</Text>
          <Text style={styles.description}>{project.description || ''}</Text>
        </View>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => setShowEditModal(true)}
        >
          <Feather name="edit-2" size={20} color="#6366F1" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} refreshControl={<RefreshControl refreshing={isLoading} onRefresh={fetchProjects} />}>
        {/* Project Info */}
        <View style={styles.projectInfo}>
          <Text style={styles.projectTitle}>{project.title}</Text>
          <Text style={styles.projectDescription}>{project.description}</Text>

          <View style={styles.projectMeta}>
            <View style={styles.metaItem}>
              <Feather name="calendar" size={16} color="#6B7280" />
              <Text style={styles.metaText}>
                {formatDate(project.dateCreated || '')} - {formatDate(project.dueDate || '')}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Feather name="dollar-sign" size={16} color="#6B7280" />
              <Text style={styles.metaText}>${project.budget.toLocaleString()}</Text>
            </View>
            <View style={styles.metaItem}>
              <Feather name="users" size={16} color="#6B7280" />
              <Text style={styles.metaText}>Workers: {project.worker_count}</Text>
            </View>
          </View>

          <View style={styles.statusContainer}>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(project.status) }]}>
              <Text style={styles.statusText}>{project.status}</Text>
            </View>
            <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(project.priority) }]}>
              <Text style={styles.priorityText}>{project.priority}</Text>
            </View>
          </View>
        </View>

        {/* Budget Overview */}
        <View style={styles.budgetCard}>
          <Text style={styles.sectionTitle}>Budget Overview</Text>
          <View style={styles.budgetInfo}>
            <View style={styles.budgetItem}>
              <Text style={styles.budgetLabel}>Total Budget</Text>
              <Text style={styles.budgetValue}>${project.budget.toLocaleString()}</Text>
            </View>
            <View style={styles.budgetItem}>
              <Text style={styles.budgetLabel}>Amount Spent</Text>
              <Text style={styles.budgetValue}>${totalPayslipAmount.toLocaleString()}</Text>
            </View>
            <View style={styles.budgetItem}>
              <Text style={styles.budgetLabel}>Remaining</Text>
              <Text style={styles.budgetValue}>${remainingBudget.toLocaleString()}</Text>
            </View>
          </View>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min(budgetPercentage, 100)}%` }
              ]}
            />
          </View>
        </View>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Project Overview</Text>
            <Text style={styles.overviewText}>
              This project has {projectWorkers.length} workers assigned and {projectPayslips.length} payslips generated.
              The current budget utilization is {budgetPercentage.toFixed(1)}%.
            </Text>
          </View>
        )}

        {activeTab === 'payslips' && (
          <View style={styles.tabContent}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Payslips</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => {
                  if (projectWorkers.length === 0) {
                    Alert.alert('No Workers', 'Please add workers to the project first before generating payslips.');
                    return;
                  }
                  setShowPaymentDatePicker(true);
                }}
              >
                <Feather name="plus" size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Pay All Workers Section */}
            {projectWorkers.length > 0 && (
              <View style={styles.payAllSection}>
                <Text style={styles.payAllTitle}>Quick Actions</Text>
                <TouchableOpacity
                  style={styles.payAllButton}
                  onPress={() => {
                    setShowPaymentDatePicker(true);
                  }}
                >
                  <Feather name="dollar-sign" size={20} color="#fff" />
                  <Text style={styles.payAllButtonText}>Generate Payslips for All Workers</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Workers List for Payment */}
            <View style={styles.workersPaymentList}>
              <Text style={styles.subsectionTitle}>Workers</Text>
              {projectWorkers.map(worker => (
                <View style={styles.workerCard} key={worker.id}>
                  <View style={styles.workerInfo}>
                    <Text style={styles.workerName}>{worker.name}</Text>
                    <Text style={styles.workerRole}>{worker.role}</Text>
                    <Text style={styles.workerPay}>Daily Wage: ${worker.daily_wage}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => handleRemoveWorker(worker)}
                  >
                    <Text style={styles.removeButtonText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            {/* Recent Payslips */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Recent Payslips</Text>
              <View style={styles.recentPayslips}>
                {projectPayslips.map(payslip => {
                  const worker = workers.find(w => w.id === payslip.worker_id);
                  return (
                    <View style={styles.payslipCard} key={payslip.id}>
                      <View style={styles.payslipInfo}>
                        <Text style={styles.payslipWorker}>
                          {worker?.name || 'Unknown Worker'}
                        </Text>
                        <Text style={styles.payslipPeriod}>
                          {formatDate(payslip.period_start)} - {formatDate(payslip.period_end)}
                        </Text>
                        <Text style={styles.payslipAmount}>
                          Basic Pay: ${payslip.basic_pay}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.viewButton}
                        onPress={() => handlePayslipPress(payslip)}
                      >
                        <Text style={styles.viewButtonText}>View</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        )}

        {activeTab === 'workers' && (
          <View style={styles.tabContent}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Team Members</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => setShowAddWorkerModal(true)}
              >
                <Feather name="plus" size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            {projectWorkers.map(worker => (
              <View key={worker.id} style={styles.workerItem}>
                <View style={styles.workerInfo}>
                  <Text style={styles.workerName}>{worker.name}</Text>
                  <Text style={styles.workerRole}>{worker.role || 'Worker'}</Text>
                </View>
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => handleRemoveWorker(worker)}
                >
                  <Feather name="x" size={20} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Add Worker Modal */}
      <Modal
        visible={showAddWorkerModal}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Worker</Text>
              <TouchableOpacity onPress={() => setShowAddWorkerModal(false)}>
                <Feather name="x" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.workerList}>
              {workers
                .filter(w => !projectWorkers.some(pw => pw.id === w.id))
                .map(worker => (
                  <TouchableOpacity
                    key={worker.id}
                    style={[
                      styles.workerOption,
                      selectedWorker?.id === worker.id && styles.selectedWorker
                    ]}
                    onPress={() => setSelectedWorker(worker)}
                  >
                    <Text style={styles.workerOptionName}>{worker.name}</Text>
                    <Text style={styles.workerOptionRole}>{worker.role || 'Worker'}</Text>
                  </TouchableOpacity>
                ))}
            </ScrollView>

            {selectedWorker && (
              <View style={styles.dateInputGroup}>
                <Text style={styles.inputLabel}>Start Date (Optional)</Text>
                <TouchableOpacity
                  style={styles.dateInput}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text style={styles.dateInputText}>
                    {selectedStartDate || 'Select start date (default: today)'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity
              style={styles.modalButton}
              onPress={handleAddWorker}
              disabled={!selectedWorker}
            >
              <Text style={styles.modalButtonText}>Add Worker</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Date Picker Modal */}
      <Modal
        visible={showDatePicker}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Start Date</Text>
              <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                <Feather name="x" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            <DateTimePicker
              value={selectedStartDate ? new Date(selectedStartDate) : new Date()}
              mode="date"
              display="default"
              onChange={(event, date) => {
                setShowDatePicker(false);
                if (date) {
                  setSelectedStartDate(date.toISOString().split('T')[0]);
                }
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Payment Date Modal */}
      <Modal
        visible={showPaymentDatePicker}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Payment Date</Text>
              <TouchableOpacity onPress={() => setShowPaymentDatePicker(false)}>
                <Feather name="x" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            <DateTimePicker
              value={paymentDate ? new Date(paymentDate) : new Date()}
              mode="date"
              display="default"
              onChange={(event, date) => {
                setShowPaymentDatePicker(false);
                if (date) {
                  setPaymentDate(date.toISOString().split('T')[0]);
                  handleGeneratePayslip(selectedWorker, selectedStartDate, paymentDate);
                }
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Payslip View Modal */}
      <Modal
        visible={showPayslipModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPayslipModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Payslip Details</Text>
              <TouchableOpacity onPress={() => setShowPayslipModal(false)}>
                <Feather name="x" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            {selectedPayslip && (
              <ScrollView style={styles.modalScrollView}>
                <View style={styles.payslipModalSection}>
                  <Text style={styles.payslipModalLabel}>Worker</Text>
                  <Text style={styles.payslipModalValue}>{selectedPayslip.worker?.name}</Text>
                </View>

                <View style={styles.payslipModalSection}>
                  <Text style={styles.payslipModalLabel}>Period</Text>
                  <Text style={styles.payslipModalValue}>
                    {formatDate(selectedPayslip.period_start)} - {formatDate(selectedPayslip.period_end)}
                  </Text>
                </View>

                <View style={styles.payslipModalSection}>
                  <Text style={styles.payslipModalLabel}>Basic Pay</Text>
                  <Text style={styles.payslipModalValue}>${selectedPayslip.basic_pay.toLocaleString()}</Text>
                </View>

                <View style={styles.payslipModalSection}>
                  <Text style={styles.payslipModalLabel}>Overtime Pay</Text>
                  <Text style={styles.payslipModalValue}>${selectedPayslip.overtime_pay.toLocaleString()}</Text>
                </View>

                <View style={styles.payslipModalSection}>
                  <Text style={styles.payslipModalLabel}>Deductions</Text>
                  <Text style={styles.payslipModalValue}>${selectedPayslip.deductions.toLocaleString()}</Text>
                </View>

                <View style={[styles.payslipModalSection, styles.payslipModalTotal]}>
                  <Text style={styles.payslipModalLabel}>Net Pay</Text>
                  <Text style={styles.payslipModalValue}>${selectedPayslip.net_pay.toLocaleString()}</Text>
                </View>

                <View style={styles.payslipModalSection}>
                  <Text style={styles.payslipModalLabel}>Status</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedPayslip.status) }]}>
                    <Text style={styles.statusText}>{selectedPayslip.status}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.downloadPayslipButton}
                  onPress={() => {
                    generatePayslipPDF(selectedPayslip);
                    setShowPayslipModal(false);
                  }}
                >
                  <Feather name="download" size={20} color="#fff" style={styles.downloadIcon} />
                  <Text style={styles.downloadButtonText}>Download Payslip</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        visible={showEditModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Project</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Feather name="x" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScrollView}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Project Title *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter project title"
                  value={editProject.title}
                  onChangeText={(text) => setEditProject({ ...editProject, title: text })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Description</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Enter project description"
                  value={editProject.description}
                  onChangeText={(text) => setEditProject({ ...editProject, description: text })}
                  multiline
                  numberOfLines={4}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Budget *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter project budget"
                  value={editProject.budget}
                  onChangeText={(text) => setEditProject({ ...editProject, budget: text })}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Start Date *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="YYYY-MM-DD"
                  value={editProject.dateCreated}
                  onChangeText={(text) => setEditProject({ ...editProject, dateCreated: text })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Due Date *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="YYYY-MM-DD"
                  value={editProject.dueDate}
                  onChangeText={(text) => setEditProject({ ...editProject, dueDate: text })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Status</Text>
                <View style={styles.statusButtons}>
                  <TouchableOpacity
                    style={[
                      styles.statusButton,
                      editProject.status === 'active' && styles.activeStatusButton
                    ]}
                    onPress={() => setEditProject({ ...editProject, status: 'active' })}
                  >
                    <Text style={[
                      styles.statusButtonText,
                      editProject.status === 'active' && styles.activeStatusButtonText
                    ]}>Active</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.statusButton,
                      editProject.status === 'complete' && styles.activeStatusButton
                    ]}
                    onPress={() => setEditProject({ ...editProject, status: 'complete' })}
                  >
                    <Text style={[
                      styles.statusButtonText,
                      editProject.status === 'complete' && styles.activeStatusButtonText
                    ]}>Complete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.modalButton}
              onPress={handleEditProject}
            >
              <Text style={styles.modalButtonText}>Save Changes</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'pending':
      return '#F59E0B';
    case 'approved':
      return '#10B981';
    case 'paid':
      return '#3B82F6';
    default:
      return '#6B7280';
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'high':
      return '#EF4444';
    case 'medium':
      return '#F59E0B';
    case 'low':
      return '#10B981';
    default:
      return '#6B7280';
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  description: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 4,
  },
  editButton: {
    padding: 8,
    backgroundColor: '#EEF2FF',
    borderRadius: 8,
  },
  workerCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  workerInfo: {
    flex: 1,
  },
  workerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  workerRole: {
    fontSize: 14,
    color: '#6B7280',
  },
  workerPay: {
    fontSize: 14,
    color: '#6366F1',
    marginTop: 4,
  },
  removeButton: {
    padding: 8,
    backgroundColor: '#FEE2E2',
    borderRadius: 8,
  },
  removeButtonText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '500',
  },
  payslipCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  payslipInfo: {
    flex: 1,
  },
  payslipWorker: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  payslipPeriod: {
    fontSize: 14,
    color: '#6B7280',
  },
  payslipAmount: {
    fontSize: 14,
    color: '#6366F1',
  },
  viewButton: {
    padding: 8,
    backgroundColor: '#EEF2FF',
    borderRadius: 8,
  },
  viewButtonText: {
    color: '#6366F1',
    fontSize: 14,
    fontWeight: '500',
  },
  content: {
    flex: 1,
  },
  projectInfo: {
    padding: 16,
  },
  projectTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  projectDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  projectMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  metaText: {
    fontSize: 14,
    color: '#6B7280',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  statusBadge: {
    padding: 4,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  priorityBadge: {
    padding: 4,
    borderRadius: 4,
  },
  priorityText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  budgetCard: {
    padding: 16,
    backgroundColor: '#F9FAFB',
    margin: 16,
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  budgetInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  budgetItem: {
    alignItems: 'center',
  },
  budgetLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  budgetValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginTop: 12,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 4,
  },
  payslipCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  payslipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  payslipTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  payslipDate: {
    fontSize: 14,
    color: '#6B7280',
  },
  payslipDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  payslipItem: {
    width: '45%',
  },
  payslipLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  payslipValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginRight: 16,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#6366F1',
  },
  tabText: {
    fontSize: 14,
    color: '#6B7280',
  },
  activeTabText: {
    color: '#6366F1',
    fontWeight: '500',
  },
  tabContent: {
    padding: 16,
  },
  overviewText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  addButton: {
    backgroundColor: '#6366F1',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  workerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 8,
    marginBottom: 8,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  workerList: {
    maxHeight: 300,
  },
  workerOption: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  selectedWorker: {
    backgroundColor: '#EEF2FF',
  },
  workerOptionName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  workerOptionRole: {
    fontSize: 12,
    color: '#6B7280',
  },
  modalButton: {
    backgroundColor: '#6366F1',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  downloadButton: {
    padding: 8,
    backgroundColor: '#EEF2FF',
    borderRadius: 8,
  },
  modalScrollView: {
    maxHeight: '80%',
  },
  payslipModalSection: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  payslipModalLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  payslipModalValue: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
  },
  payslipModalTotal: {
    borderBottomWidth: 0,
    marginTop: 8,
  },
  downloadPayslipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6366F1',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  downloadIcon: {
    marginRight: 8,
  },
  downloadButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 14,
    color: '#6B7280',
  },
  statusButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  statusButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  activeStatusButton: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  statusButtonText: {
    fontSize: 14,
    color: '#6B7280',
  },
  activeStatusButtonText: {
    color: '#fff',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  input: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
  },
  textArea: {
    height: 120,
  },
  dateInputGroup: {
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  dateInput: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
  },
  dateInputText: {
    fontSize: 14,
    color: '#111827',
  },
  payAllSection: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  payAllTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  payAllButton: {
    backgroundColor: '#6366F1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  payAllButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  workersPaymentList: {
    marginBottom: 24,
  },
  subsectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  recentPayslips: {
    marginTop: 8,
  },
}); 

