export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      workers: {
        Row: {
          id: string
          name: string
          role: string
          status: string
          hourly_rate: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          role: string
          status?: string
          hourly_rate: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          role?: string
          status?: string
          hourly_rate?: number
          created_at?: string
          updated_at?: string
        }
      }
      attendance: {
        Row: {
          id: string
          worker_id: string
          check_in: string
          check_out: string | null
          status: string
          created_at: string
        }
        Insert: {
          id?: string
          worker_id: string
          check_in: string
          check_out?: string | null
          status?: string
          created_at?: string
        }
        Update: {
          id?: string
          worker_id?: string
          check_in?: string
          check_out?: string | null
          status?: string
          created_at?: string
        }
      }
      payslips: {
        Row: {
          id: string
          worker_id: string
          period_start: string
          period_end: string
          amount: number
          status: string
          created_at: string
        }
        Insert: {
          id?: string
          worker_id: string
          period_start: string
          period_end: string
          amount: number
          status?: string
          created_at?: string
        }
        Update: {
          id?: string
          worker_id?: string
          period_start?: string
          period_end?: string
          amount?: number
          status?: string
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}