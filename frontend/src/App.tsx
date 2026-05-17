import React, { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { Button } from 'antd'
import { useAppMessage } from '@/hooks/useAppMessage'
import { LogoutOutlined, BellOutlined } from '@ant-design/icons'
import Login from '@/pages/Login'
import TestPage from '@/pages/TestPage'
import CaseManagement from '@/pages/CaseManagement'
import TemplateManagement from '@/pages/TemplateManagement'
import RuleManagement from '@/pages/RuleManagement'
import StrategyManagement from '@/pages/StrategyManagement'
import ToolResponse from '@/pages/ToolResponse'
import UserManagement from '@/pages/UserManagement'
import { useAuthStore } from '@/stores/authStore'

const NAV_ITEMS = [
  { path: '/', label: '测试页面' },
  { path: '/cases', label: '用例管理' },
  { path: '/templates', label: '消息模板' },
  { path: '/rules', label: '响应规则' },
  { path: '/strategies', label: '策略管理' },
  { path: '/tool-response', label: '工具响应' },
  { path: '/users', label: '用户管理' },
]

const TopBar: React.FC = () => {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const message = useAppMessage()

  const handleLogout = () => {
    logout()
    message.success('已退出登录')
    navigate('/login')
  }

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '0 24px',
      height: 48,
      background: '#000',
      borderBottom: '1px solid #1a1a1a',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ color: '#1677ff', fontWeight: 700, fontSize: 16 }}>WS Mock</span>
        <span style={{ color: '#555', fontSize: 12 }}>|</span>
        <span style={{ color: '#ccc', fontSize: 13 }}>{user?.username || '未登录'}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <BellOutlined style={{ color: '#666', fontSize: 16, cursor: 'pointer' }} />
        <Button
          type="primary"
          danger
          size="small"
          icon={<LogoutOutlined />}
          onClick={handleLogout}
          style={{ borderRadius: 4 }}
        >
          登出
        </Button>
      </div>
    </div>
  )
}

const NavBar: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      padding: '0 24px',
      height: 48,
      background: '#000',
      borderBottom: '1px solid #1a1a1a',
      gap: 0,
    }}>
      {NAV_ITEMS.map((item) => {
        const isActive = location.pathname === item.path
        return (
          <div
            key={item.path}
            onClick={() => navigate(item.path)}
            style={{
              padding: '12px 20px',
              color: isActive ? '#fff' : '#888',
              fontSize: 14,
              cursor: 'pointer',
              borderBottom: isActive ? '2px solid #1677ff' : '2px solid transparent',
              transition: 'all 0.2s',
              fontWeight: isActive ? 500 : 400,
              whiteSpace: 'nowrap',
            }}
          >
            {item.label}
          </div>
        )
      })}
    </div>
  )
}

const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#000' }}>
      <TopBar />
      <NavBar />
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  )
}

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  useEffect(() => {
    useAuthStore.getState().initFromStorage()
  }, [])

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <MainLayout>{children}</MainLayout>
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<ProtectedRoute><TestPage /></ProtectedRoute>} />
        <Route path="/cases" element={<ProtectedRoute><CaseManagement /></ProtectedRoute>} />
        <Route path="/templates" element={<ProtectedRoute><TemplateManagement /></ProtectedRoute>} />
        <Route path="/rules" element={<ProtectedRoute><RuleManagement /></ProtectedRoute>} />
        <Route path="/strategies" element={<ProtectedRoute><StrategyManagement /></ProtectedRoute>} />
        <Route path="/tool-response" element={<ProtectedRoute><ToolResponse /></ProtectedRoute>} />
        <Route path="/users" element={<ProtectedRoute><UserManagement /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}
