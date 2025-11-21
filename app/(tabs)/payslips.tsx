import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useStore } from '../../lib/store';
import { format } from 'date-fns';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export default function Payslips() {
  const { workers, payslips, fetchWorkers, fetchPayslips, generatePayslip, updatePayslipStatus, isLoading, error, currentCompany } = useStore();
  const [selectedWorker, setSelectedWorker] = useState<string | null>(null);
  const [isGenerateModalVisible, setIsGenerateModalVisible] = useState(false);
  const [showPayslipModal, setShowPayslipModal] = useState(false);
  const [selectedPayslip, setSelectedPayslip] = useState<any>(null);
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchWorkers();
  }, []);

  useEffect(() => {
    if (selectedWorker) {
      fetchPayslips(selectedWorker);
    }
  }, [selectedWorker]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        fetchWorkers(),
        selectedWorker ? fetchPayslips(selectedWorker) : Promise.resolve()
      ]);
    } catch (error) {
      console.error('Error refreshing payslips:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleGeneratePayslip = async () => {
    if (!selectedWorker || !periodStart || !periodEnd) {
      alert('Please fill in all fields');
      return;
    }

    try {
      await generatePayslip(selectedWorker, periodStart, periodEnd);
      setIsGenerateModalVisible(false);
      setPeriodStart('');
      setPeriodEnd('');
    } catch (error) {
      alert('Error generating payslip: ' + error.message);
    }
  };

  const handleUpdateStatus = async (payslipId: string, newStatus: 'approved' | 'paid') => {
    try {
      await updatePayslipStatus(payslipId, newStatus);
    } catch (error) {
      alert('Error updating payslip status: ' + error.message);
    }
  };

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

  const generatePayslipPDF = async (payslip: any) => {
    try {
      const worker = workers.find(w => w.id === payslip.worker_id);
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

  const handlePayslipPress = (payslip: any) => {
    console.log('Payslip pressed:', payslip); // Debug log
    setSelectedPayslip(payslip);
    setShowPayslipModal(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Payslips</Text>
        <TouchableOpacity
          style={styles.generateButton}
          onPress={() => setIsGenerateModalVisible(true)}
        >
          <Feather name="plus" size={20} color="#fff" />
          <Text style={styles.generateButtonText}>Generate</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.workerSelector}>
        <Text style={styles.label}>Select Worker</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {workers.map(worker => (
            <TouchableOpacity
              key={worker.id}
              style={[
                styles.workerButton,
                selectedWorker === worker.id && styles.selectedWorkerButton
              ]}
              onPress={() => setSelectedWorker(worker.id)}
            >
              <Text style={[
                styles.workerButtonText,
                selectedWorker === worker.id && styles.selectedWorkerButtonText
              ]}>
                {worker.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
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

        {selectedWorker && payslips.map(payslip => (
          <TouchableOpacity
            key={payslip.id}
            style={styles.payslipCard}
            onPress={() => handlePayslipPress(payslip)}
            activeOpacity={0.7}
          >
            <View style={styles.payslipHeader}>
              <Feather name="file-text" size={24} color="#007AFF" />
              <Text style={styles.payslipTitle}>
                {format(new Date(payslip.period_start), 'MMM d')} - {format(new Date(payslip.period_end), 'MMM d, yyyy')}
              </Text>
            </View>

            <View style={styles.payslipDetails}>
              <View style={styles.detailItem}>
                <Feather name="calendar" size={16} color="#6B7280" />
                <Text style={styles.detailText}>
                  {format(new Date(payslip.created_at), 'MMM d, yyyy')}
                </Text>
              </View>

              <View style={styles.detailItem}>
                <Feather name="dollar-sign" size={16} color="#6B7280" />
                <Text style={styles.detailText}>
                  ${payslip.net_pay?.toFixed(2) || '0.00'}
                </Text>
              </View>
            </View>

            <View style={styles.payslipFooter}>
              <View style={[
                styles.statusBadge,
                { backgroundColor: getStatusColor(payslip.status) }
              ]}>
                <Text style={styles.statusText}>{payslip.status}</Text>
              </View>

              {payslip.status === 'pending' && (
                <TouchableOpacity
                  style={styles.approveButton}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleUpdateStatus(payslip.id, 'approved');
                  }}
                >
                  <Text style={styles.approveButtonText}>Approve</Text>
                </TouchableOpacity>
              )}

              {payslip.status === 'approved' && (
                <TouchableOpacity
                  style={styles.payButton}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleUpdateStatus(payslip.id, 'paid');
                  }}
                >
                  <Text style={styles.payButtonText}>Mark as Paid</Text>
                </TouchableOpacity>
              )}
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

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
              <TouchableOpacity
                onPress={() => setShowPayslipModal(false)}
                style={styles.closeButton}
              >
                <Feather name="x" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            {selectedPayslip && (
              <ScrollView style={styles.modalScrollView}>
                <View style={styles.payslipModalSection}>
                  <Text style={styles.payslipModalLabel}>Worker</Text>
                  <Text style={styles.payslipModalValue}>
                    {workers.find(w => w.id === selectedPayslip.worker_id)?.name}
                  </Text>
                </View>

                <View style={styles.payslipModalSection}>
                  <Text style={styles.payslipModalLabel}>Period</Text>
                  <Text style={styles.payslipModalValue}>
                    {format(new Date(selectedPayslip.period_start), 'MMM d, yyyy')} - {format(new Date(selectedPayslip.period_end), 'MMM d, yyyy')}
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
        visible={isGenerateModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsGenerateModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Generate Payslip</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Period Start</Text>
              <TextInput
                style={styles.input}
                value={periodStart}
                onChangeText={setPeriodStart}
                placeholder="YYYY-MM-DD"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Period End</Text>
              <TextInput
                style={styles.input}
                value={periodEnd}
                onChangeText={setPeriodEnd}
                placeholder="YYYY-MM-DD"
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setIsGenerateModalVisible(false)}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.generateButton]}
                onPress={handleGeneratePayslip}
              >
                <Text style={[styles.buttonText, styles.generateButtonText]}>
                  Generate
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  generateButtonText: {
    color: '#fff',
    marginLeft: 8,
    fontWeight: '600',
  },
  workerSelector: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4B5563',
    marginBottom: 8,
  },
  workerButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  selectedWorkerButton: {
    backgroundColor: '#007AFF',
  },
  workerButtonText: {
    fontSize: 14,
    color: '#4B5563',
  },
  selectedWorkerButtonText: {
    color: '#fff',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  payslipCard: {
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
  payslipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  payslipTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  payslipDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    marginLeft: 4,
    fontSize: 14,
    color: '#6B7280',
  },
  payslipFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  approveButton: {
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  payButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  approveButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  payButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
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
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    color: '#111827',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },
  modalButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    minWidth: 80,
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
  },
  buttonText: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '500',
    color: '#4B5563',
  },
  generateButtonText: {
    color: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  closeButton: {
    padding: 8,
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
    backgroundColor: '#007AFF',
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
});

