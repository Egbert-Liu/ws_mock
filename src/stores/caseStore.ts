import { create } from 'zustand';
import { TestCase } from '@/types';
import { loadCases as dbLoadCases, saveCase as dbSaveCase, deleteCase as dbDeleteCase, setActiveCase as dbSetActiveCase, getActiveCaseId as dbGetActiveCaseId } from '@/utils/database';
import { exportCaseToJson, exportAllCasesToJson, importCasesFromJson } from '@/utils/caseDb';
import { useAuthStore } from './authStore';

interface CaseState {
  cases: TestCase[];
  activeCaseId: string | null;
  isLoading: boolean;
  loadCases: () => Promise<void>;
  saveCase: (testCase: TestCase) => Promise<void>;
  deleteCase: (id: string) => Promise<void>;
  setActiveCase: (id: string | null) => Promise<void>;
  getActiveCase: () => TestCase | null;
  exportCase: (id: string) => Promise<string | null>;
  exportAllCases: () => Promise<string>;
  importCases: (jsonData: string) => Promise<number>;
  updateLocalCase: (id: string, updates: Partial<TestCase>) => void;
}

export const useCaseStore = create<CaseState>((set, get) => ({
  cases: [],
  activeCaseId: null,
  isLoading: false,

  loadCases: async () => {
    const employeeId = useAuthStore.getState().employeeId;
    if (!employeeId) return;

    set({ isLoading: true });
    try {
      const cases = await dbLoadCases(employeeId);
      const activeCaseId = await dbGetActiveCaseId(employeeId);
      set({ cases, activeCaseId, isLoading: false });
    } catch (error) {
      console.error('Failed to load cases:', error);
      set({ isLoading: false });
    }
  },

  saveCase: async (testCase) => {
    const employeeId = useAuthStore.getState().employeeId;
    if (!employeeId) return;

    try {
      await dbSaveCase(employeeId, testCase);
      
      // Update local state
      const { cases } = get();
      const existingIndex = cases.findIndex(c => c.id === testCase.id);
      
      if (existingIndex >= 0) {
        const updatedCases = [...cases];
        updatedCases[existingIndex] = { ...testCase, updatedAt: new Date().toISOString() };
        set({ cases: updatedCases });
      } else {
        // Reload to get the actual ID from database
        await get().loadCases();
      }
    } catch (error) {
      console.error('Failed to save case:', error);
    }
  },

  deleteCase: async (id) => {
    const employeeId = useAuthStore.getState().employeeId;
    if (!employeeId) return;

    try {
      await dbDeleteCase(employeeId, id);
      
      set((state) => ({
        cases: state.cases.filter((c) => c.id !== id),
        activeCaseId: state.activeCaseId === id ? null : state.activeCaseId,
      }));
    } catch (error) {
      console.error('Failed to delete case:', error);
    }
  },

  setActiveCase: async (id) => {
    const employeeId = useAuthStore.getState().employeeId;
    if (!employeeId) return;

    try {
      await dbSetActiveCase(employeeId, id);
      set({ activeCaseId: id });
    } catch (error) {
      console.error('Failed to set active case:', error);
    }
  },

  getActiveCase: () => {
    const { cases, activeCaseId } = get();
    return cases.find((c) => c.id === activeCaseId) || null;
  },

  exportCase: async (id) => {
    const employeeId = useAuthStore.getState().employeeId;
    if (!employeeId) return null;

    return await exportCaseToJson(employeeId, id);
  },

  exportAllCases: async () => {
    const employeeId = useAuthStore.getState().employeeId;
    if (!employeeId) return '[]';

    return await exportAllCasesToJson(employeeId);
  },

  importCases: async (jsonData) => {
    const employeeId = useAuthStore.getState().employeeId;
    if (!employeeId) return 0;

    const count = await importCasesFromJson(employeeId, jsonData);
    await get().loadCases();
    return count;
  },

  updateLocalCase: (id, updates) => {
    set((state) => ({
      cases: state.cases.map((c) =>
        c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c
      ),
    }));
  },
}));
