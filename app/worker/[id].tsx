import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ViewStyle, TextStyle } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useStore } from '../../lib/store';
import { getDb } from '../../lib/db';
import { Worker, Payslip, Attendance } from '../../lib/db';
import { colors, typography, spacing, borderRadius, shadows } from '../lib/theme';

export default function WorkerDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'overview' | 'payslips' | 'attendance'>('overview');
  const [workerPayslips, setWorkerPayslips] = useState<Payslip[]>([]);
  const [workerAttendance, setWorkerAttendance] = useState<Attendance[]>([]);
  const { workers } = useStore();

  useEffect(() => {
    if (id && typeof id === 'string') {
      const fetchData = async () => {
        try {
          const db = getDb();
          // Fetch payslips
          const payslips = await db.getAllAsync<Payslip>('SELECT * FROM payslips WHERE worker_id = ? ORDER BY created_at DESC', [id]);
          setWorkerPayslips(payslips);

          // Fetch attendance
          const attendance = await db.getAllAsync<Attendance>('SELECT * FROM attendance WHERE worker_id = ? ORDER BY date DESC', [id]);
          setWorkerAttendance(attendance);
        } catch (error) {
          console.error('Error fetching worker details:', error);
        }
      };

      fetchData();
    }
  }, [id]);

  const worker = workers.find(w => w.id === id);
  if (!worker) return null;

  const totalEarnings = workerPayslips.reduce((sum, payslip) => sum + payslip.net_pay, 0);
  const totalAttendance = workerAttendance.length;
  const presentDays = workerAttendance.filter(a => a.status === 'present').length;
  const halfDays = workerAttendance.filter(a => a.status === 'half-day').length;
  const attendancePercentage = (presentDays + (halfDays * 0.5)) / totalAttendance * 100 || 0;

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: false
        }}
      />

      <View style={styles.content}>
        <View style={styles.titleBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Feather name="chevron-left" size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.title}>{worker.name}</Text>
        </View>

        <ScrollView style={styles.scrollContent}>
          <View style={styles.infoSection}>
            <View style={styles.avatar}>
              <Feather name="user" size={40} color="#6366F1" />
            </View>
            <Text style={styles.workerRole}>{worker.role || 'Worker'}</Text>
          </View>

          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <View style={styles.statIcon}>
                <Feather name="dollar-sign" size={20} color="#10B981" />
              </View>
              <View>
                <Text style={styles.statLabel}>Total Earnings</Text>
                <Text style={styles.statValue}>${totalEarnings.toLocaleString()}</Text>
              </View>
            </View>

            <View style={styles.statItem}>
              <View style={styles.statIcon}>
                <Feather name="calendar" size={20} color="#6366F1" />
              </View>
              <View>
                <Text style={styles.statLabel}>Attendance</Text>
                <Text style={styles.statValue}>{attendancePercentage.toFixed(1)}%</Text>
              </View>
            </View>

            <View style={styles.statItem}>
              <View style={styles.statIcon}>
                <Feather name="clock" size={20} color="#F59E0B" />
              </View>
              <View>
                <Text style={styles.statLabel}>Daily Wage</Text>
                <Text style={styles.statValue}>${worker.daily_wage.toLocaleString()}</Text>
              </View>
            </View>
          </View>

          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'overview' && styles.activeTab]}
              onPress={() => setActiveTab('overview')}
            >
              <Text style={[styles.tabText, activeTab === 'overview' && styles.activeTabText]}>Overview</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'payslips' && styles.activeTab]}
              onPress={() => setActiveTab('payslips')}
            >
              <Text style={[styles.tabText, activeTab === 'payslips' && styles.activeTabText]}>Payslips</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'attendance' && styles.activeTab]}
              onPress={() => setActiveTab('attendance')}
            >
              <Text style={[styles.tabText, activeTab === 'attendance' && styles.activeTabText]}>Attendance</Text>
            </TouchableOpacity>
          </View>

          {activeTab === 'overview' && (
            <View style={styles.tabContent}>
              <Text style={styles.sectionTitle}>Overview</Text>
              <Text style={styles.overviewText}>
                {worker.name} has worked {presentDays} full days and {halfDays} half days.
                Total earnings amount to ${totalEarnings.toLocaleString()}.
              </Text>
            </View>
          )}

          {activeTab === 'payslips' && (
            <View style={styles.tabContent}>
              <Text style={styles.sectionTitle}>Payslips</Text>
              {workerPayslips.map(payslip => (
                <View key={payslip.id} style={styles.payslipCard}>
                  <View style={styles.payslipHeader}>
                    <Text style={styles.payslipDate}>
                      {format(new Date(payslip.period_start), 'MMM d')} - {format(new Date(payslip.period_end), 'MMM d, yyyy')}
                    </Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(payslip.status) }]}>
                      <Text style={styles.statusText}>{payslip.status}</Text>
                    </View>
                  </View>
                  <View style={styles.payslipDetails}>
                    <View style={styles.payslipItem}>
                      <Text style={styles.payslipLabel}>Basic Pay</Text>
                      <Text style={styles.payslipValue}>${payslip.basic_pay.toLocaleString()}</Text>
                    </View>
                    <View style={styles.payslipItem}>
                      <Text style={styles.payslipLabel}>Overtime</Text>
                      <Text style={styles.payslipValue}>${payslip.overtime_pay.toLocaleString()}</Text>
                    </View>
                    <View style={styles.payslipItem}>
                      <Text style={styles.payslipLabel}>Deductions</Text>
                      <Text style={styles.payslipValue}>${payslip.deductions.toLocaleString()}</Text>
                    </View>
                    <View style={styles.payslipItem}>
                      <Text style={styles.payslipLabel}>Net Pay</Text>
                      <Text style={styles.payslipValue}>${payslip.net_pay.toLocaleString()}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}

          {activeTab === 'attendance' && (
            <View style={styles.tabContent}>
              <Text style={styles.sectionTitle}>Attendance Record</Text>
              {workerAttendance.map(record => (
                <View key={record.id} style={styles.attendanceCard}>
                  <Text style={styles.attendanceDate}>
                    {format(new Date(record.date), 'MMM d, yyyy')}
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: getAttendanceColor(record.status) }]}>
                    <Text style={styles.statusText}>{record.status}</Text>
                  </View>
                  {record.overtime_hours > 0 && (
                    <Text style={styles.overtimeText}>
                      +{record.overtime_hours} hours overtime
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case 'paid':
      return colors.success;
    case 'pending':
      return colors.warning;
    case 'cancelled':
      return colors.error;
    default:
      return colors.text.tertiary;
  }
};

const getAttendanceColor = (status: string) => {
  switch (status.toLowerCase()) {
    case 'present':
      return colors.success;
    case 'half_day':
      return colors.warning;
    case 'absent':
      return colors.error;
    default:
      return colors.text.tertiary;
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  } as ViewStyle,
  content: {
    flex: 1,
  } as ViewStyle,
  scrollContent: {
    flex: 1,
  } as ViewStyle,
  titleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.light,
  } as ViewStyle,
  backButton: {
    padding: spacing.sm,
    marginRight: spacing.sm,
  } as ViewStyle,
  title: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
  } as TextStyle,
  infoSection: {
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
  } as ViewStyle,
  avatar: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  } as ViewStyle,
  workerRole: {
    fontSize: typography.fontSize.md,
    color: colors.text.secondary,
  } as TextStyle,
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing.md,
    gap: spacing.md,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
  } as ViewStyle,
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '45%',
  } as ViewStyle,
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surfaceDark,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  } as ViewStyle,
  statLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.text.tertiary,
  } as TextStyle,
  statValue: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.primary,
  } as TextStyle,
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.light,
  } as ViewStyle,
  tab: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginRight: spacing.md,
  } as ViewStyle,
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
  } as ViewStyle,
  tabText: {
    fontSize: typography.fontSize.sm,
    color: colors.text.tertiary,
  } as TextStyle,
  activeTabText: {
    color: colors.primary,
    fontWeight: typography.fontWeight.medium,
  } as TextStyle,
  tabContent: {
    padding: spacing.md,
  } as ViewStyle,
  sectionTitle: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  } as TextStyle,
  overviewText: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    lineHeight: 20,
  } as TextStyle,
  payslipCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.small,
  } as ViewStyle,
  payslipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  } as ViewStyle,
  payslipDate: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.primary,
  } as TextStyle,
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.xs,
  } as ViewStyle,
  statusText: {
    color: colors.surface,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
  } as TextStyle,
  payslipDetails: {
    gap: spacing.sm,
  } as ViewStyle,
  payslipItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  } as ViewStyle,
  payslipLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.text.tertiary,
  } as TextStyle,
  payslipValue: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.primary,
  } as TextStyle,
  attendanceCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadows.small,
  } as ViewStyle,
  attendanceDate: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.primary,
  } as TextStyle,
  overtimeText: {
    fontSize: typography.fontSize.xs,
    color: colors.warning,
    marginLeft: spacing.sm,
  } as TextStyle,
}); 