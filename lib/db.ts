import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('contractor_management.db');

export const initDatabase = () => {
  db.execSync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      contact_email TEXT NOT NULL,
      contact_phone TEXT,
      address TEXT,
      registration_number TEXT,
      owner_id TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS workers (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      contact_number TEXT,
      role TEXT,
      employment_start_date TEXT NOT NULL,
      daily_wage REAL NOT NULL,
      status TEXT CHECK(status IN ('active', 'inactive')) NOT NULL,
      company_id TEXT NOT NULL,
      assigned_projects TEXT, -- JSON string of array
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies (id)
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      start_date TEXT NOT NULL,
      due_date TEXT NOT NULL,
      status TEXT CHECK(status IN ('active', 'in-progress', 'completed', 'on-hold')) NOT NULL,
      priority TEXT CHECK(priority IN ('low', 'medium', 'high')) NOT NULL,
      budget REAL NOT NULL,
      spent_budget REAL NOT NULL,
      progress REAL NOT NULL,
      leader TEXT NOT NULL,
      company_id TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies (id)
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY NOT NULL,
      worker_id TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT CHECK(status IN ('present', 'absent', 'half-day', 'leave')) NOT NULL,
      overtime_hours REAL NOT NULL,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (worker_id) REFERENCES workers (id)
    );

    CREATE TABLE IF NOT EXISTS payslips (
      id TEXT PRIMARY KEY NOT NULL,
      worker_id TEXT NOT NULL,
      period_start TEXT NOT NULL,
      period_end TEXT NOT NULL,
      basic_pay REAL NOT NULL,
      overtime_pay REAL NOT NULL,
      deductions REAL NOT NULL,
      net_pay REAL NOT NULL,
      status TEXT CHECK(status IN ('pending', 'approved', 'paid')) NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (worker_id) REFERENCES workers (id)
    );

    CREATE TABLE IF NOT EXISTS project_tasks (
      id TEXT PRIMARY KEY NOT NULL,
      project_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT CHECK(status IN ('todo', 'in-progress', 'completed')) NOT NULL,
      due_date TEXT NOT NULL,
      assignees TEXT, -- JSON string of array
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects (id)
    );

    CREATE TABLE IF NOT EXISTS project_files (
      id TEXT PRIMARY KEY NOT NULL,
      project_id TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      url TEXT NOT NULL,
      uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects (id)
    );

    CREATE TABLE IF NOT EXISTS project_workers (
      project_id TEXT NOT NULL,
      worker_id TEXT NOT NULL,
      PRIMARY KEY (project_id, worker_id),
      FOREIGN KEY (project_id) REFERENCES projects (id),
      FOREIGN KEY (worker_id) REFERENCES workers (id)
    );
  `);
};

export const getDb = () => db;

export type Company = {
  id: string;
  name: string;
  contact_email: string;
  contact_phone?: string;
  address?: string;
  registration_number?: string;
  owner_id: string;
  created_at: string;
  updated_at: string;
};

export type Worker = {
  id: string;
  name: string;
  contact_number?: string;
  role?: string;
  employment_start_date: string;
  daily_wage: number;
  status: 'active' | 'inactive';
  company_id: string;
  assigned_projects: string[];
  created_at: string;
  updated_at: string;
};

export type Project = {
  id: string;
  title: string;
  description: string;
  start_date: string;
  due_date: string;
  status: 'active' | 'in-progress' | 'completed' | 'on-hold';
  priority: 'low' | 'medium' | 'high';
  budget: number;
  spent_budget: number;
  progress: number;
  leader: string;
  company_id: string;
  created_at: string;
  updated_at: string;
};

export type Attendance = {
  id: string;
  worker_id: string;
  date: string;
  status: 'present' | 'absent' | 'half-day' | 'leave';
  overtime_hours: number;
  notes?: string;
  created_at: string;
  updated_at: string;
};

export type Payslip = {
  id: string;
  worker_id: string;
  period_start: string;
  period_end: string;
  basic_pay: number;
  overtime_pay: number;
  deductions: number;
  net_pay: number;
  status: 'pending' | 'approved' | 'paid';
  created_at: string;
  updated_at: string;
};

// Helper to generate UUIDs (simple version for offline)
export const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};
