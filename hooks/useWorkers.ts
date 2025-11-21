import { useEffect, useState } from 'react';
import { getDb, generateUUID } from '@/lib/db';
import type { Worker } from '@/lib/db';

export function useWorkers() {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchWorkers();
  }, []);

  async function fetchWorkers() {
    try {
      setLoading(true);
      const db = getDb();
      const result = await db.getAllAsync<Worker>('SELECT * FROM workers ORDER BY created_at DESC');
      setWorkers(result);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }

  async function addWorker(worker: Omit<Worker, 'id' | 'created_at' | 'updated_at'>) {
    try {
      const db = getDb();
      const id = generateUUID();
      const now = new Date().toISOString();
      const newWorker: Worker = {
        ...worker,
        id,
        created_at: now,
        updated_at: now,
      };

      await db.runAsync(
        `INSERT INTO workers (id, name, contact_number, role, employment_start_date, daily_wage, status, company_id, assigned_projects, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newWorker.id,
          newWorker.name,
          newWorker.contact_number ?? null,
          newWorker.role ?? null,
          newWorker.employment_start_date,
          newWorker.daily_wage,
          newWorker.status,
          newWorker.company_id,
          JSON.stringify(newWorker.assigned_projects),
          newWorker.created_at,
          newWorker.updated_at
        ]
      );

      setWorkers(prev => [newWorker, ...prev]);
      return newWorker;
    } catch (error) {
      throw error instanceof Error ? error : new Error('An error occurred');
    }
  }

  async function updateWorker(id: string, updates: Partial<Worker>) {
    try {
      const db = getDb();
      const keys = Object.keys(updates);
      const values = keys.map(key => {
        const value = updates[key as keyof Worker];
        if (key === 'assigned_projects' && Array.isArray(value)) {
          return JSON.stringify(value);
        }
        return value === undefined ? null : value;
      }) as (string | number | null)[];

      const fields = keys.map(key => `${key} = ?`).join(', ');

      if (fields.length === 0) return;

      await db.runAsync(
        `UPDATE workers SET ${fields} WHERE id = ?`,
        [...values, id]
      );

      // Fetch updated worker to ensure consistency
      const updatedWorker = await db.getFirstAsync<Worker>('SELECT * FROM workers WHERE id = ?', [id]);

      if (updatedWorker) {
        setWorkers(prev => prev.map(worker =>
          worker.id === id ? updatedWorker : worker
        ));
        return updatedWorker;
      }
    } catch (error) {
      throw error instanceof Error ? error : new Error('An error occurred');
    }
  }

  return {
    workers,
    loading,
    error,
    addWorker,
    updateWorker,
    refetch: fetchWorkers,
  };
}