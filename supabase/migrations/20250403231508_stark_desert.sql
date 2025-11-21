/*
  # Initial Schema Setup for Contractor Management System

  1. New Tables
    - `workers`
      - `id` (uuid, primary key)
      - `name` (text)
      - `role` (text)
      - `status` (text)
      - `hourly_rate` (numeric)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `attendance`
      - `id` (uuid, primary key)
      - `worker_id` (uuid, foreign key)
      - `check_in` (timestamp)
      - `check_out` (timestamp)
      - `status` (text)
      - `created_at` (timestamp)
    
    - `payslips`
      - `id` (uuid, primary key)
      - `worker_id` (uuid, foreign key)
      - `period_start` (date)
      - `period_end` (date)
      - `amount` (numeric)
      - `status` (text)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users
*/

-- Create workers table
CREATE TABLE IF NOT EXISTS workers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  hourly_rate numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create attendance table
CREATE TABLE IF NOT EXISTS attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id uuid REFERENCES workers(id) ON DELETE CASCADE,
  check_in timestamptz NOT NULL,
  check_out timestamptz,
  status text NOT NULL DEFAULT 'on_time',
  created_at timestamptz DEFAULT now()
);

-- Create payslips table
CREATE TABLE IF NOT EXISTS payslips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id uuid REFERENCES workers(id) ON DELETE CASCADE,
  period_start date NOT NULL,
  period_end date NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE payslips ENABLE ROW LEVEL SECURITY;

-- Create policies for workers table
CREATE POLICY "Allow authenticated users full access to workers"
  ON workers
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create policies for attendance table
CREATE POLICY "Allow authenticated users full access to attendance"
  ON attendance
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create policies for payslips table
CREATE POLICY "Allow authenticated users full access to payslips"
  ON payslips
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);