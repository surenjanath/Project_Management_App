import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock session type to mimic Supabase session structure roughly, or just what we need
export type Session = {
  user: {
    id: string;
    email: string;
    user_metadata: {
      full_name?: string;
    };
  };
  access_token: string;
};

interface AuthState {
  session: Session | null;
  isLoading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signOut: () => Promise<void>;
  checkStoredSession: () => Promise<void>;
}

export const useAuth = create<AuthState>((set) => ({
  session: null,
  isLoading: true,
  error: null,

  checkStoredSession: async () => {
    try {
      const storedSession = await AsyncStorage.getItem('local_auth_session');
      if (storedSession) {
        set({ session: JSON.parse(storedSession) });
      }
    } catch (err) {
      console.error('Error checking stored session:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  signIn: async (email: string, password: string) => {
    try {
      set({ isLoading: true, error: null });

      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 500));

      // Mock successful login for any non-empty credentials
      if (!email || !password) {
        throw new Error('Email and password are required');
      }

      const mockSession: Session = {
        user: {
          id: 'local-user-id',
          email: email,
          user_metadata: {
            full_name: 'Local User',
          },
        },
        access_token: 'mock-token',
      };

      await AsyncStorage.setItem('local_auth_session', JSON.stringify(mockSession));
      set({ session: mockSession });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to sign in';
      set({ error: message });
      throw err;
    } finally {
      set({ isLoading: false });
    }
  },

  signUp: async (email: string, password: string, fullName: string) => {
    try {
      set({ isLoading: true, error: null });

      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 500));

      const mockSession: Session = {
        user: {
          id: 'local-user-id',
          email: email,
          user_metadata: {
            full_name: fullName,
          },
        },
        access_token: 'mock-token',
      };

      await AsyncStorage.setItem('local_auth_session', JSON.stringify(mockSession));
      set({ session: mockSession });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to sign up';
      set({ error: message });
      throw err;
    } finally {
      set({ isLoading: false });
    }
  },

  signOut: async () => {
    try {
      set({ isLoading: true, error: null });
      await AsyncStorage.removeItem('local_auth_session');
      set({ session: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to sign out';
      set({ error: message });
      throw err;
    } finally {
      set({ isLoading: false });
    }
  },
}));