import { create } from 'zustand';
import { AuthData } from '@/types';
import { initDatabase, ensureUser } from '@/utils/database';

interface AuthState {
  isAuthenticated: boolean;
  employeeId: string | null;
  loginTime: string | null;
  userId: number | null;
  isLoading: boolean;
  login: (employeeId: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

const AUTH_KEY = 'auth';

export const useAuthStore = create<AuthState>((set, get) => ({
  isAuthenticated: false,
  employeeId: null,
  loginTime: null,
  userId: null,
  isLoading: true,

  login: async (employeeId: string) => {
    await initDatabase();
    const userId = await ensureUser(employeeId);
    
    const authData: AuthData = {
      employeeId,
      loginTime: new Date().toISOString(),
    };
    localStorage.setItem(AUTH_KEY, JSON.stringify(authData));
    
    set({
      isAuthenticated: true,
      employeeId,
      loginTime: authData.loginTime,
      userId,
      isLoading: false,
    });
  },

  logout: () => {
    localStorage.removeItem(AUTH_KEY);
    set({
      isAuthenticated: false,
      employeeId: null,
      loginTime: null,
      userId: null,
    });
  },

  checkAuth: async () => {
    try {
      await initDatabase();
      const authData = localStorage.getItem(AUTH_KEY);
      if (authData) {
        const parsed = JSON.parse(authData) as AuthData;
        const userId = await ensureUser(parsed.employeeId);
        set({
          isAuthenticated: true,
          employeeId: parsed.employeeId,
          loginTime: parsed.loginTime,
          userId,
          isLoading: false,
        });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('Failed to check auth:', error);
      set({ isLoading: false });
    }
  },
}));
