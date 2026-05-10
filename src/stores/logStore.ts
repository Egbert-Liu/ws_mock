import { create } from 'zustand';
import { LogEntry } from '@/types';
import { loadLogs as dbLoadLogs, addLog as dbAddLog, clearLogs as dbClearLogs, exportLogs as dbExportLogs } from '@/utils/database';
import { useAuthStore } from './authStore';

interface LogState {
  logs: LogEntry[];
  isPaused: boolean;
  autoScroll: boolean;
  isLoading: boolean;
  loadLogs: () => Promise<void>;
  addLog: (entry: Omit<LogEntry, 'id' | 'timestamp'>) => Promise<void>;
  clearLogs: () => Promise<void>;
  setPaused: (paused: boolean) => void;
  setAutoScroll: (autoScroll: boolean) => void;
  exportLogs: () => Promise<string>;
}

export const useLogStore = create<LogState>((set) => ({
  logs: [],
  isPaused: false,
  autoScroll: true,
  isLoading: false,

  loadLogs: async () => {
    const employeeId = useAuthStore.getState().employeeId;
    if (!employeeId) return;

    set({ isLoading: true });
    try {
      const logs = await dbLoadLogs(employeeId);
      set({ logs, isLoading: false });
    } catch (error) {
      console.error('Failed to load logs:', error);
      set({ isLoading: false });
    }
  },

  addLog: async (entry) => {
    const employeeId = useAuthStore.getState().employeeId;
    if (!employeeId) return;

    try {
      const newEntry = await dbAddLog(employeeId, entry);
      
      set((state) => ({
        logs: [...state.logs.slice(-999), newEntry],
      }));
    } catch (error) {
      console.error('Failed to add log:', error);
      // Still add to local state even if DB fails
      const newEntry: LogEntry = {
        ...entry,
        id: `log_${Date.now()}`,
        timestamp: new Date().toISOString(),
      };
      set((state) => ({
        logs: [...state.logs.slice(-999), newEntry],
      }));
    }
  },

  clearLogs: async () => {
    const employeeId = useAuthStore.getState().employeeId;
    if (!employeeId) return;

    try {
      await dbClearLogs(employeeId);
      set({ logs: [] });
    } catch (error) {
      console.error('Failed to clear logs:', error);
      set({ logs: [] });
    }
  },

  setPaused: (paused) => {
    set({ isPaused: paused });
  },

  setAutoScroll: (autoScroll) => {
    set({ autoScroll });
  },

  exportLogs: async () => {
    const employeeId = useAuthStore.getState().employeeId;
    if (!employeeId) return '[]';

    return await dbExportLogs(employeeId);
  },
}));
