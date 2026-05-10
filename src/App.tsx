import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useLogStore } from '@/stores/logStore';
import { useCaseStore } from '@/stores/caseStore';
import { useConnectionStore } from '@/stores/connectionStore';
import { initDatabase } from '@/utils/database';
import { LoginPage } from '@/components/Login/LoginPage';
import { Header } from '@/components/Layout/Header';
import { SidePanel } from '@/components/Layout/SidePanel';
import { MainContent } from '@/components/Layout/MainContent';

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-dark flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-primary-light border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-slate-400">正在初始化数据库...</p>
      </div>
    </div>
  );
}

function App() {
  const { isAuthenticated, isLoading, checkAuth } = useAuthStore();
  const { loadLogs } = useLogStore();
  const { loadCases } = useCaseStore();
  const { loadResponseRules } = useConnectionStore();
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    async function init() {
      try {
        await initDatabase();
        setDbReady(true);
        await checkAuth();
      } catch (error) {
        console.error('Failed to initialize:', error);
        setDbReady(true);
      }
    }
    init();
  }, [checkAuth]);

  useEffect(() => {
    if (isAuthenticated && dbReady) {
      loadLogs();
      loadCases();
      loadResponseRules();
    }
  }, [isAuthenticated, dbReady, loadLogs, loadCases, loadResponseRules]);

  if (!dbReady || isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <div className="h-screen flex flex-col bg-dark">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <SidePanel />
        <MainContent />
      </div>
    </div>
  );
}

export default App;
