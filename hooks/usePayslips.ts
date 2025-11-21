import { useEffect, useState } from 'react';
import { getDb, generateUUID } from '@/lib/db';
import type { Payslip, Worker } from '@/lib/db';

export function usePayslips() {
  const [payslips, setPayslips] = useState<(Payslip & { workers: Pick<Worker, 'id' | 'name'> })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPayslips();
  }, []);

  async function fetchPayslips() {
    try {
      setLoading(true);
      const db = getDb();
      // Perform a join to get worker details
      const result = await db.getAllAsync<Payslip & { worker_name: string }>(`
        SELECT p.*, w.name as worker_name 
        FROM payslips p 
        JOIN workers w ON p.worker_id = w.id 
        ORDER BY p.period_end DESC
      `);

      // Map to match the expected structure
      const formattedResult = result.map(row => ({
        ...row,
        workers: {
          id: row.worker_id,
          name: row.worker_name
        }
      }));

      setPayslips(formattedResult);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }

  async function generatePayslip(
    workerId: string,
    periodStart: Date,
    periodEnd: Date,
    amount: number
  ) {
    try {
      const db = getDb();
      const id = generateUUID();
      const now = new Date().toISOString();

      // Calculate basic pay, overtime, deductions etc. (simplified for now)
      const basicPay = amount;
      const overtimePay = 0;
      const deductions = 0;
      const netPay = basicPay + overtimePay - deductions;

      const newPayslip: Payslip = {
        id,
        worker_id: workerId,
        period_start: periodStart.toISOString(),
        period_end: periodEnd.toISOString(),
        basic_pay: basicPay,
        overtime_pay: overtimePay,
        deductions: deductions,
        net_pay: netPay,
        status: 'pending',
        created_at: now,
        updated_at: now,
      };

      await db.runAsync(
        `INSERT INTO payslips (id, worker_id, period_start, period_end, basic_pay, overtime_pay, deductions, net_pay, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newPayslip.id,
          newPayslip.worker_id,
          newPayslip.period_start,
          newPayslip.period_end,
          newPayslip.basic_pay,
          newPayslip.overtime_pay,
          newPayslip.deductions,
          newPayslip.net_pay,
          newPayslip.status,
          newPayslip.created_at,
          newPayslip.updated_at
        ]
      );

      // Fetch worker name for the state update
      const worker = await db.getFirstAsync<{ name: string }>('SELECT name FROM workers WHERE id = ?', [workerId]);

      const payslipWithWorker = {
        ...newPayslip,
        workers: {
          id: workerId,
          name: worker?.name || 'Unknown'
        }
      };

      setPayslips(prev => [payslipWithWorker, ...prev]);
      return payslipWithWorker;
    } catch (error) {
      throw error instanceof Error ? error : new Error('An error occurred');
    }
  }

  async function updatePayslipStatus(id: string, status: string) {
    try {
      const db = getDb();
      await db.runAsync('UPDATE payslips SET status = ? WHERE id = ?', [status, id]);

      // Fetch updated payslip to ensure consistency
      const updatedPayslip = await db.getFirstAsync<Payslip>('SELECT * FROM payslips WHERE id = ?', [id]);

      if (updatedPayslip) {
        // We need to fetch the worker info again or find it from previous state. 
        // For simplicity, let's just update the status in the local state if we find it.
        setPayslips(prev => prev.map(p => {
          if (p.id === id) {
            return { ...p, ...updatedPayslip };
          }
          return p;
        }));
        return updatedPayslip;
      }
    } catch (error) {
      throw error instanceof Error ? error : new Error('An error occurred');
    }
  }

  return {
    payslips,
    loading,
    error,
    generatePayslip,
    updatePayslipStatus,
    refetch: fetchPayslips,
  };
}