import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDb, generateUUID } from './db';
import type { Company, Worker, Attendance, Payslip, Project } from './db';
import NetInfo from '@react-native-community/netinfo';

// Project Management Types
export interface ProjectWorker {
  id: string;
  name: string;
  role: string;
  contactNumber: string;
  dailyWage: number;
  startDate: string;
}

export interface Task {
  id: string;
  project_id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in-progress' | 'completed';
  due_date: string;
  assignees: string[];
  created_at: string;
}

export interface ProjectFile {
  id: string;
  project_id: string;
  name: string;
  type: string;
  url: string;
  uploaded_at: string;
}

// Extend Project type from db to include UI specific fields
export interface ProjectUI extends Project {
  dateCreated: string;
  dueDate: string;
  name: string;
  files: string[];
  worker_count: number;
}

interface AppState {
  // Company State
  currentCompany: Company | null;

  // Project Management State
  projects: ProjectUI[];
  projectTasks: Task[];
  projectWorkers: ProjectWorker[];
  projectFiles: ProjectFile[];
  workers: Worker[];
  attendanceRecords: Attendance[];
  payslips: Payslip[];

  // Company Actions
  fetchCompany: () => Promise<void>;
  createCompany: (company: Omit<Company, 'id' | 'owner_id' | 'created_at' | 'updated_at'>) => Promise<void>;
  updateCompany: (updates: Partial<Company>) => Promise<void>;

  // Project Actions
  fetchProjects: () => Promise<void>;
  addProject: (project: Omit<Project, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  updateProject: (id: string, updates: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;

  // Task Actions
  addTask: (task: Omit<Task, 'id' | 'created_at'>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;

  // Worker Assignment Actions
  assignWorkerToProject: (projectId: string, workerId: string) => Promise<void>;
  removeWorkerFromProject: (projectId: string, workerId: string) => Promise<void>;

  // File Actions
  addFile: (file: Omit<ProjectFile, 'id' | 'uploaded_at'>) => void;
  deleteFile: (id: string) => void;

  // Project Utility Actions
  calculateProjectProgress: (projectId: string) => void;
  updateProjectBudget: (projectId: string, amount: number) => void;

  // Worker Management Actions
  fetchWorkers: () => Promise<void>;
  addWorker: (worker: Omit<Worker, 'id' | 'company_id' | 'assigned_projects' | 'created_at' | 'updated_at'>) => Promise<Worker>;
  updateWorker: (id: string, updates: Partial<Worker>) => Promise<void>;
  deleteWorker: (id: string) => Promise<void>;

  // Attendance Actions
  fetchAttendance: (date: string) => Promise<void>;
  markAttendance: (workerId: string, date: string, status: Attendance['status'], overtimeHours: number) => Promise<void>;

  // Payslip Actions
  fetchPayslips: () => Promise<void>;
  generatePayslip: (workerId: string, startDate: string, endDate: string) => Promise<void>;
  updatePayslipStatus: (id: string, status: Payslip['status']) => Promise<void>;

  isOnline: boolean;
  syncStatus: 'idle' | 'syncing' | 'error';
  lastSynced: string | null;
  error: string | null;
  isLoading: boolean;
  syncData: () => Promise<void>;
  checkConnection: () => Promise<void>;

  fetchProjectFiles: (projectId: string) => Promise<void>;
  addProjectFile: (file: Omit<ProjectFile, 'id' | 'uploaded_at'>) => Promise<void>;
  deleteProjectFile: (fileId: string) => Promise<void>;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial State
      currentCompany: null,
      projects: [],
      projectTasks: [],
      projectWorkers: [],
      projectFiles: [],
      workers: [],
      attendanceRecords: [],
      payslips: [],
      isOnline: true,
      syncStatus: 'idle',
      lastSynced: null,
      error: null,
      isLoading: false,

      // Company Actions
      fetchCompany: async () => {
        try {
          const db = getDb();
          // For offline, we assume single user/company or just get the first one
          const company = await db.getFirstAsync<Company>('SELECT * FROM companies LIMIT 1');
          if (company) {
            set({ currentCompany: company });
          }
        } catch (error) {
          console.error('Error fetching company:', error);
        }
      },

      createCompany: async (company) => {
        try {
          const db = getDb();
          const id = generateUUID();
          const ownerId = 'local-owner'; // Mock owner ID
          const now = new Date().toISOString();

          await db.runAsync(
            `INSERT INTO companies (id, name, contact_email, contact_phone, address, registration_number, owner_id, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, company.name, company.contact_email, company.contact_phone || null, company.address || null, company.registration_number || null, ownerId, now, now]
          );

          const newCompany = { ...company, id, owner_id: ownerId, created_at: now, updated_at: now };
          set({ currentCompany: newCompany as Company });
        } catch (error) {
          console.error('Error creating company:', error);
          throw error;
        }
      },

      updateCompany: async (updates) => {
        const { currentCompany } = get();
        if (!currentCompany) throw new Error('No company selected');

        try {
          const db = getDb();
          const keys = Object.keys(updates);
          const values = Object.values(updates);
          const fields = keys.map(key => `${key} = ?`).join(', ');

          if (fields.length === 0) return;

          await db.runAsync(
            `UPDATE companies SET ${fields} WHERE id = ?`,
            [...values, currentCompany.id]
          );

          const updatedCompany = { ...currentCompany, ...updates };
          set({ currentCompany: updatedCompany as Company });
        } catch (error) {
          console.error('Error updating company:', error);
          throw error;
        }
      },

      // Project Actions
      fetchProjects: async () => {
        try {
          const db = getDb();
          const projects = await db.getAllAsync<Project>('SELECT * FROM projects ORDER BY created_at DESC');

          const projectsWithDetails = await Promise.all(projects.map(async (p) => {
            // Get worker count
            const result = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM project_workers WHERE project_id = ?', [p.id]);
            const workerCount = result?.count || 0;

            // Get files (ids)
            const files = await db.getAllAsync<{ id: string }>('SELECT id FROM project_files WHERE project_id = ?', [p.id]);

            return {
              ...p,
              dateCreated: p.start_date,
              dueDate: p.due_date,
              name: p.title,
              files: files.map(f => f.id),
              worker_count: workerCount
            };
          }));

          set({ projects: projectsWithDetails });
        } catch (error) {
          console.error('Error fetching projects:', error);
        }
      },

      addProject: async (project) => {
        const { currentCompany } = get();
        if (!currentCompany) throw new Error('No company selected');

        try {
          const db = getDb();
          const id = generateUUID();
          const now = new Date().toISOString();

          const newProject: Project = {
            ...project,
            id,
            company_id: currentCompany.id,
            status: 'active', // Default status
            progress: 0,
            spent_budget: 0,
            created_at: now,
            updated_at: now
          };

          await db.runAsync(
            `INSERT INTO projects (id, title, description, start_date, due_date, status, priority, budget, spent_budget, progress, leader, company_id, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [newProject.id, newProject.title, newProject.description, newProject.start_date, newProject.due_date, newProject.status, newProject.priority, newProject.budget, newProject.spent_budget, newProject.progress, newProject.leader, newProject.company_id, newProject.created_at, newProject.updated_at]
          );

          const projectUI: ProjectUI = {
            ...newProject,
            dateCreated: newProject.start_date,
            dueDate: newProject.due_date,
            name: newProject.title,
            files: [],
            worker_count: 0
          };

          set(state => ({
            projects: [projectUI, ...state.projects],
          }));
        } catch (error) {
          console.error('Error adding project:', error);
          throw error;
        }
      },

      updateProject: async (id, updates) => {
        try {
          const db = getDb();
          const keys = Object.keys(updates);
          const values = Object.values(updates);
          const fields = keys.map(key => `${key} = ?`).join(', ');

          if (fields.length === 0) return;

          await db.runAsync(
            `UPDATE projects SET ${fields} WHERE id = ?`,
            [...values, id]
          );

          set(state => ({
            projects: state.projects.map(p =>
              p.id === id ? { ...p, ...updates } : p
            ),
          }));
        } catch (error) {
          console.error('Error updating project:', error);
          throw error;
        }
      },

      deleteProject: async (id) => {
        try {
          const db = getDb();
          await db.runAsync('DELETE FROM projects WHERE id = ?', [id]);
          await db.runAsync('DELETE FROM project_workers WHERE project_id = ?', [id]);
          await db.runAsync('DELETE FROM project_tasks WHERE project_id = ?', [id]);
          await db.runAsync('DELETE FROM project_files WHERE project_id = ?', [id]);

          set(state => ({
            projects: state.projects.filter(project => project.id !== id),
            projectTasks: state.projectTasks.filter((task) => task.project_id !== id),
            projectFiles: state.projectFiles.filter((file) => file.project_id !== id),
          }));
        } catch (error) {
          console.error('Error deleting project:', error);
          throw error;
        }
      },

      addTask: async (task) => {
        try {
          const db = getDb();
          const id = generateUUID();
          const now = new Date().toISOString();
          const newTask: Task = { ...task, id, created_at: now };

          await db.runAsync(
            `INSERT INTO project_tasks (id, project_id, title, description, status, due_date, assignees, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [newTask.id, newTask.project_id, newTask.title, newTask.description || null, newTask.status, newTask.due_date, JSON.stringify(newTask.assignees), newTask.created_at]
          );

          set(state => ({
            projectTasks: [newTask, ...state.projectTasks],
          }));

          get().calculateProjectProgress(task.project_id);
        } catch (error) {
          console.error('Error adding task:', error);
        }
      },

      updateTask: async (id, updates) => {
        try {
          const db = getDb();
          const keys = Object.keys(updates);
          const values = keys.map(key => {
            const val = updates[key as keyof Task];
            if (key === 'assignees' && Array.isArray(val)) return JSON.stringify(val);
            return val === undefined ? null : val;
          });
          const fields = keys.map(key => `${key} = ?`).join(', ');

          if (fields.length === 0) return;

          await db.runAsync(
            `UPDATE project_tasks SET ${fields} WHERE id = ?`,
            [...values, id] as (string | number | null)[]
          );

          set(state => ({
            projectTasks: state.projectTasks.map(task =>
              task.id === id ? { ...task, ...updates } : task
            ),
          }));

          const task = get().projectTasks.find(t => t.id === id);
          if (task) {
            get().calculateProjectProgress(task.project_id);
          }
        } catch (error) {
          console.error('Error updating task:', error);
        }
      },

      deleteTask: async (id) => {
        try {
          const task = get().projectTasks.find(t => t.id === id);
          if (!task) return;

          const db = getDb();
          await db.runAsync('DELETE FROM project_tasks WHERE id = ?', [id]);

          set(state => ({
            projectTasks: state.projectTasks.filter(t => t.id !== id),
          }));

          get().calculateProjectProgress(task.project_id);
        } catch (error) {
          console.error('Error deleting task:', error);
        }
      },

      assignWorkerToProject: async (projectId, workerId) => {
        set({ isLoading: true, error: null });
        try {
          const db = getDb();
          await db.runAsync(
            'INSERT INTO project_workers (project_id, worker_id) VALUES (?, ?)',
            [projectId, workerId]
          );

          // Also update worker's assigned_projects JSON
          const worker = get().workers.find(w => w.id === workerId);
          if (worker) {
            const newAssigned = [...worker.assigned_projects, projectId];
            await db.runAsync(
              'UPDATE workers SET assigned_projects = ? WHERE id = ?',
              [JSON.stringify(newAssigned), workerId]
            );

            set(state => ({
              workers: state.workers.map(w =>
                w.id === workerId
                  ? { ...w, assigned_projects: newAssigned }
                  : w
              ),
            }));
          }

          // Update project worker count
          set(state => ({
            projects: state.projects.map(p =>
              p.id === projectId ? { ...p, worker_count: p.worker_count + 1 } : p
            )
          }));

        } catch (error) {
          console.error('Error assigning worker to project:', error);
          set({ error: 'Failed to assign worker to project' });
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },

      removeWorkerFromProject: async (projectId, workerId) => {
        set({ isLoading: true, error: null });
        try {
          const db = getDb();
          await db.runAsync(
            'DELETE FROM project_workers WHERE project_id = ? AND worker_id = ?',
            [projectId, workerId]
          );

          // Also update worker's assigned_projects JSON
          const worker = get().workers.find(w => w.id === workerId);
          if (worker) {
            const newAssigned = worker.assigned_projects.filter(id => id !== projectId);
            await db.runAsync(
              'UPDATE workers SET assigned_projects = ? WHERE id = ?',
              [JSON.stringify(newAssigned), workerId]
            );

            set(state => ({
              workers: state.workers.map(w =>
                w.id === workerId
                  ? { ...w, assigned_projects: newAssigned }
                  : w
              ),
            }));
          }

          // Update project worker count
          set(state => ({
            projects: state.projects.map(p =>
              p.id === projectId ? { ...p, worker_count: Math.max(0, p.worker_count - 1) } : p
            )
          }));

        } catch (error) {
          console.error('Error removing worker from project:', error);
          set({ error: 'Failed to remove worker from project' });
          throw error;
          const values = Object.values(updates);
          const fields = keys.map(key => `${key} = ?`).join(', ');

          if (fields.length === 0) return;

          await db.runAsync(
            `UPDATE projects SET ${fields} WHERE id = ?`,
            [...values, id]
          );

          set(state => ({
            projects: state.projects.map(p =>
              p.id === id ? { ...p, ...updates } : p
            ),
          }));
        } catch (error) {
          console.error('Error updating project:', error);
          throw error;
        }
      },

      deleteProject: async (id) => {
        try {
          const db = getDb();
          await db.runAsync('DELETE FROM projects WHERE id = ?', [id]);
          await db.runAsync('DELETE FROM project_workers WHERE project_id = ?', [id]);
          await db.runAsync('DELETE FROM project_tasks WHERE project_id = ?', [id]);
          await db.runAsync('DELETE FROM project_files WHERE project_id = ?', [id]);

          set(state => ({
            projects: state.projects.filter(project => project.id !== id),
            projectTasks: state.projectTasks.filter((task) => task.project_id !== id),
            projectFiles: state.projectFiles.filter((file) => file.project_id !== id),
          }));
        } catch (error) {
          console.error('Error deleting project:', error);
          throw error;
        }
      },

      addTask: async (task) => {
        try {
          const db = getDb();
          const id = generateUUID();
          const now = new Date().toISOString();
          const newTask: Task = { ...task, id, created_at: now };

          await db.runAsync(
            `INSERT INTO project_tasks (id, project_id, title, description, status, due_date, assignees, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [newTask.id, newTask.project_id, newTask.title, newTask.description || null, newTask.status, newTask.due_date, JSON.stringify(newTask.assignees), newTask.created_at]
          );

          set(state => ({
            projectTasks: [newTask, ...state.projectTasks],
          }));

          get().calculateProjectProgress(task.project_id);
        } catch (error) {
          console.error('Error adding task:', error);
        }
      },

      updateTask: async (id, updates) => {
        try {
          const db = getDb();
          const keys = Object.keys(updates);
          const values = keys.map(key => {
            const val = updates[key as keyof Task];
            if (key === 'assignees' && Array.isArray(val)) return JSON.stringify(val);
            return val === undefined ? null : val;
          });
          const fields = keys.map(key => `${key} = ?`).join(', ');

          if (fields.length === 0) return;

          await db.runAsync(
            `UPDATE project_tasks SET ${fields} WHERE id = ?`,
            [...values, id] as (string | number | null)[]
          );

          set(state => ({
            projectTasks: state.projectTasks.map(task =>
              task.id === id ? { ...task, ...updates } : task
            ),
          }));

          const task = get().projectTasks.find(t => t.id === id);
          if (task) {
            get().calculateProjectProgress(task.project_id);
          }
        } catch (error) {
          console.error('Error updating task:', error);
        }
      },

      deleteTask: async (id) => {
        try {
          const task = get().projectTasks.find(t => t.id === id);
          if (!task) return;

          const db = getDb();
          await db.runAsync('DELETE FROM project_tasks WHERE id = ?', [id]);

          set(state => ({
            projectTasks: state.projectTasks.filter(t => t.id !== id),
          }));

          get().calculateProjectProgress(task.project_id);
        } catch (error) {
          console.error('Error deleting task:', error);
        }
      },

      assignWorkerToProject: async (projectId, workerId) => {
        set({ isLoading: true, error: null });
        try {
          const db = getDb();
          await db.runAsync(
            'INSERT INTO project_workers (project_id, worker_id) VALUES (?, ?)',
            [projectId, workerId]
          );

          // Also update worker's assigned_projects JSON
          const worker = get().workers.find(w => w.id === workerId);
          if (worker) {
            const newAssigned = [...worker.assigned_projects, projectId];
            await db.runAsync(
              'UPDATE workers SET assigned_projects = ? WHERE id = ?',
              [JSON.stringify(newAssigned), workerId]
            );

            set(state => ({
              workers: state.workers.map(w =>
                w.id === workerId
                  ? { ...w, assigned_projects: newAssigned }
                  : w
              ),
            }));
          }

          // Update project worker count
          set(state => ({
            projects: state.projects.map(p =>
              p.id === projectId ? { ...p, worker_count: p.worker_count + 1 } : p
            )
          }));

        } catch (error) {
          console.error('Error assigning worker to project:', error);
          set({ error: 'Failed to assign worker to project' });
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },

      removeWorkerFromProject: async (projectId, workerId) => {
        set({ isLoading: true, error: null });
        try {
          const db = getDb();
          await db.runAsync(
            'DELETE FROM project_workers WHERE project_id = ? AND worker_id = ?',
            [projectId, workerId]
          );

          // Also update worker's assigned_projects JSON
          const worker = get().workers.find(w => w.id === workerId);
          if (worker) {
            const newAssigned = worker.assigned_projects.filter(id => id !== projectId);
            await db.runAsync(
              'UPDATE workers SET assigned_projects = ? WHERE id = ?',
              [JSON.stringify(newAssigned), workerId]
            );

            set(state => ({
              workers: state.workers.map(w =>
                w.id === workerId
                  ? { ...w, assigned_projects: newAssigned }
                  : w
              ),
            }));
          }

          // Update project worker count
          set(state => ({
            projects: state.projects.map(p =>
              p.id === projectId ? { ...p, worker_count: Math.max(0, p.worker_count - 1) } : p
            )
          }));

        } catch (error) {
          console.error('Error removing worker from project:', error);
          set({ error: 'Failed to remove worker from project' });
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },

      addFile: (file) => {
        get().addProjectFile(file);
      },

      deleteFile: (id) => {
        get().deleteProjectFile(id);
      },

      calculateProjectProgress: async (projectId) => {
        try {
          const db = getDb();
          const tasks = await db.getAllAsync<Task>('SELECT * FROM project_tasks WHERE project_id = ?', [projectId]);

          if (!tasks || tasks.length === 0) {
            set(state => ({
              projects: state.projects.map(project =>
                project.id === projectId ? { ...project, progress: 0 } : project
              ),
            }));
            return;
          }

          const completedTasks = tasks.filter(task => task.status === 'completed').length;
          const progress = Math.round((completedTasks / tasks.length) * 100);

          // Update project progress in DB
          await db.runAsync('UPDATE projects SET progress = ? WHERE id = ?', [progress, projectId]);

          set(state => ({
            projects: state.projects.map(project =>
              project.id === projectId ? { ...project, progress } : project
            ),
          }));
        } catch (error) {
          console.error("Error calculating progress", error);
        }
      },

      updateProjectBudget: (projectId, amount) => {
        const project = get().projects.find(p => p.id === projectId);
        if (project) {
          get().updateProject(projectId, { spent_budget: project.spent_budget + amount });
        }
      },

      // Worker Management Actions
      fetchWorkers: async () => {
        set({ isLoading: true, error: null });
        try {
          const db = getDb();
          const workers = await db.getAllAsync<Worker>('SELECT * FROM workers ORDER BY created_at DESC');

          // Parse assigned_projects JSON
          const parsedWorkers = workers.map(w => ({
            ...w,
            assigned_projects: typeof w.assigned_projects === 'string' ? JSON.parse(w.assigned_projects) : w.assigned_projects || []
          }));

          set({ workers: parsedWorkers });
        } catch (error) {
          console.error('Error fetching workers:', error);
          set({ error: 'Failed to fetch workers' });
        } finally {
          set({ isLoading: false });
        }
      },

      addWorker: async (worker) => {
        const { currentCompany } = get();
        if (!currentCompany) {
          set({ error: 'No company selected' });
          throw new Error('No company selected');
        }

        set({ isLoading: true, error: null });
        try {
          const db = getDb();
          const id = generateUUID();
          const now = new Date().toISOString();

          const newWorker: Worker = {
            ...worker,
            id,
            company_id: currentCompany.id,
            assigned_projects: [],
            created_at: now,
            updated_at: now
          };

          await db.runAsync(
            `INSERT INTO workers (id, name, contact_number, role, employment_start_date, daily_wage, status, company_id, assigned_projects, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [newWorker.id, newWorker.name, newWorker.contact_number || null, newWorker.role || null, newWorker.employment_start_date, newWorker.daily_wage, newWorker.status, newWorker.company_id, JSON.stringify(newWorker.assigned_projects), newWorker.created_at, newWorker.updated_at]
          );

          set(state => ({
            workers: [newWorker, ...state.workers],
          }));

          return newWorker;
        } catch (error) {
          console.error('Error adding worker:', error);
          set({ error: 'Failed to add worker' });
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },

      updateWorker: async (id, updates) => {
        set({ isLoading: true, error: null });
        try {
          const db = getDb();
          const keys = Object.keys(updates);
          const values = keys.map(key => {
            const val = updates[key as keyof Worker];
            if (key === 'assigned_projects' && Array.isArray(val)) return JSON.stringify(val);
            return val === undefined ? null : val;
          });
          const fields = keys.map(key => `${key} = ?`).join(', ');

          if (fields.length === 0) return;

          await db.runAsync(
            `UPDATE workers SET ${fields} WHERE id = ?`,
            [...values, id] as (string | number | null)[]
          );

          set(state => ({
            workers: state.workers.map(worker =>
              worker.id === id ? { ...worker, ...updates } : worker
            ),
          }));
        } catch (error) {
          console.error('Error updating worker:', error);
          set({ error: 'Failed to update worker' });
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },

      deleteWorker: async (id) => {
        try {
          set({ isLoading: true });
          const db = getDb();

          // Delete dependencies
          await db.runAsync('DELETE FROM attendance WHERE worker_id = ?', [id]);
          await db.runAsync('DELETE FROM payslips WHERE worker_id = ?', [id]);
          await db.runAsync('DELETE FROM project_workers WHERE worker_id = ?', [id]);
          await db.runAsync('DELETE FROM workers WHERE id = ?', [id]);

          set(state => ({
            workers: state.workers.filter(w => w.id !== id),
            isLoading: false,
          }));
        } catch (error) {
          console.error('Error deleting worker:', error);
          set({ isLoading: false });
          throw error;
        }
      },

      // Attendance Actions
      fetchAttendance: async (date) => {
        try {
          const db = getDb();
          const attendance = await db.getAllAsync<Attendance & { worker_name: string }>(
            `SELECT a.*, w.name as worker_name 
              FROM attendance a 
              JOIN workers w ON a.worker_id = w.id 
              WHERE a.date = ?`,
            [date]
          );

          const formattedAttendance = attendance.map(a => ({
            ...a,
            worker: { id: a.worker_id, name: a.worker_name }
          }));

          set({ attendanceRecords: formattedAttendance as any });
        } catch (error) {
          console.error("Error fetching attendance", error);
        }
      },

      markAttendance: async (workerId, date, status, overtimeHours) => {
        try {
          const db = getDb();
          const id = generateUUID();
          const now = new Date().toISOString();

          // Check if exists
          const existing = await db.getFirstAsync<{ id: string }>('SELECT id FROM attendance WHERE worker_id = ? AND date = ?', [workerId, date]);

          if (existing) {
            await db.runAsync(
              'UPDATE attendance SET status = ?, overtime_hours = ?, updated_at = ? WHERE id = ?',
              [status, overtimeHours, now, existing.id]
            );
          } else {
            await db.runAsync(
              'INSERT INTO attendance (id, worker_id, date, status, overtime_hours, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
              [id, workerId, date, status, overtimeHours, now, now]
            );
          }

          // Refresh attendance for that date
          get().fetchAttendance(date);

        } catch (error) {
          console.error("Error marking attendance", error);
          throw error;
        }
      },

      // Payslip Actions
      fetchPayslips: async () => {
        try {
          const db = getDb();
          const payslips = await db.getAllAsync<Payslip & { worker_name: string }>(
            `SELECT p.*, w.name as worker_name 
                 FROM payslips p 
                 JOIN workers w ON p.worker_id = w.id 
                 ORDER BY p.created_at DESC`
          );

          const formattedPayslips = payslips.map(p => ({
            ...p,
            worker: { id: p.worker_id, name: p.worker_name }
          }));

          set({ payslips: formattedPayslips as any });
        } catch (error) {
          console.error("Error fetching payslips", error);
          throw error;
        }
      },

      generatePayslip: async (workerId, startDate, endDate) => {
        try {
          const db = getDb();
          const worker = get().workers.find(w => w.id === workerId);
          if (!worker) throw new Error('Worker not found');

          // Calculate stats
          const attendance = await db.getAllAsync<Attendance>(
            'SELECT * FROM attendance WHERE worker_id = ? AND date >= ? AND date <= ?',
            [workerId, startDate, endDate]
          );

          const workingDays = attendance.filter(r => r.status === 'present').length;
          const halfDays = attendance.filter(r => r.status === 'half-day').length;
          const overtimeHours = attendance.reduce((sum, r) => sum + (r.overtime_hours || 0), 0);

          const basicPay = (workingDays + halfDays * 0.5) * worker.daily_wage;
          const overtimePay = overtimeHours * (worker.daily_wage / 8) * 1.5;
          const deductions = 0;
          const netPay = basicPay + overtimePay - deductions;

          const id = generateUUID();
          const now = new Date().toISOString();

          const newPayslip: Payslip = {
            id,
            worker_id: workerId,
            period_start: startDate,
            period_end: endDate,
            basic_pay: basicPay,
            overtime_pay: overtimePay,
            deductions,
            net_pay: netPay,
            status: 'pending',
            created_at: now,
            updated_at: now
          };

          await db.runAsync(
            `INSERT INTO payslips (id, worker_id, period_start, period_end, basic_pay, overtime_pay, deductions, net_pay, status, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, workerId, startDate, endDate, basicPay, overtimePay, deductions, netPay, 'pending', now, now]
          );

          set(state => ({
            payslips: [newPayslip, ...state.payslips]
          }));

        } catch (error) {
          console.error("Error generating payslip", error);
          throw error;
        }
      },

      updatePayslipStatus: async (id, status) => {
        try {
          const db = getDb();
          await db.runAsync('UPDATE payslips SET status = ? WHERE id = ?', [status, id]);

          set(state => ({
            payslips: state.payslips.map(p => p.id === id ? { ...p, status } : p)
          }));
        } catch (error) {
          console.error("Error updating payslip status", error);
          throw error;
        }
      },

      syncData: async () => {
        // No-op for offline
        set({ syncStatus: 'idle', lastSynced: new Date().toISOString() });
      },
      checkConnection: async () => {
        set({ isOnline: true });
      },

      fetchProjectFiles: async (projectId) => {
        try {
          const db = getDb();
          const files = await db.getAllAsync<ProjectFile>('SELECT * FROM project_files WHERE project_id = ? ORDER BY uploaded_at DESC', [projectId]);
          set({ projectFiles: files });
        } catch (error) {
          console.error("Error fetching project files", error);
          throw error;
        }
      },

      addProjectFile: async (file) => {
        try {
          const db = getDb();
          const id = generateUUID();
          const now = new Date().toISOString();
          const newFile: ProjectFile = { ...file, id, uploaded_at: now };

          await db.runAsync(
            'INSERT INTO project_files (id, project_id, name, type, url, uploaded_at) VALUES (?, ?, ?, ?, ?, ?)',
            [id, newFile.project_id, newFile.name, newFile.type, newFile.url, now]
          );

          set(state => ({
            projectFiles: [newFile, ...state.projectFiles]
          }));
        } catch (error) {
          console.error("Error adding project file", error);
          throw error;
        }
      },

      deleteProjectFile: async (fileId) => {
        try {
          const db = getDb();
          await db.runAsync('DELETE FROM project_files WHERE id = ?', [fileId]);
          set(state => ({
            projectFiles: state.projectFiles.filter(f => f.id !== fileId)
          }));
        } catch (error) {
          console.error("Error deleting project file", error);
          throw error;
        }
      },

    }),
    {
      name: 'construction-app-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);