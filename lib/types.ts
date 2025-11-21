export interface Worker {
  id: string;
  name: string;
  role?: string;
  daily_wage: number;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  start_date: string;
  due_date: string;
  status: string;
  priority: string;
  budget: number;
  created_at: string;
  updated_at: string;
}

export interface Payslip {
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
  worker?: {
    id: string;
    name: string;
  };
}

export interface ProjectWorker {
  project_id: string;
  worker_id: string;
  created_at: string;
}

export interface Attendance {
  id: string;
  worker_id: string;
  date: string;
  status: 'present' | 'absent' | 'half_day';
  overtime_hours: number;
  created_at: string;
  updated_at: string;
} 