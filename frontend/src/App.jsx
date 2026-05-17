import { Routes, Route, Navigate } from 'react-router-dom'
import { App as AntApp } from 'antd'
import { useAuth } from './context/AuthContext'
import { TemplateProvider } from './context/TemplateContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import TestPage from './pages/TestPage'
import TestCaseManage from './pages/TestCaseManage'
import TemplateManage from './pages/TemplateManage'
import RuleManage from './pages/RuleManage'
import StrategyManage from './pages/StrategyManage'
import ToolResponseManage from './pages/ToolResponseManage'

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? children : <Navigate to="/login" replace />
}

function App() {
  const { isAuthenticated } = useAuth()

  return (
    <AntApp>
    <TemplateProvider>
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout>
              <Routes>
                <Route path="/" element={<TestPage />} />
                <Route path="/test" element={<TestPage />} />
                <Route path="/cases" element={<TestCaseManage />} />
                <Route path="/templates" element={<TemplateManage />} />
                <Route path="/rules" element={<RuleManage />} />
                <Route path="/strategies" element={<StrategyManage />} />
                <Route path="/tools" element={<ToolResponseManage />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
    </TemplateProvider>
    </AntApp>
  )
}

export default App
