import { createContext, useContext, useState, useEffect } from 'react'
import { login as apiLogin, register as apiRegister, getUserInfo } from '../api/auth'
import { getToken, setToken, removeToken, getUser, setUser, removeUser } from '../utils/storage'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = getToken()
    const storedUser = getUser()
    if (token && storedUser) {
      setUserState(storedUser)
      setIsAuthenticated(true)
    }
    setLoading(false)
  }, [])

  const login = async (username, password) => {
    console.log('[AuthContext] login called - username:', username)
    console.log('[AuthContext] password length:', password?.length)
    try {
      console.log('[AuthContext] Calling API login...')
      const data = await apiLogin({ username, password })
      console.log('[AuthContext] API response:', data)
      setToken(data.access_token)
      setUser(data.user)
      setUserState(data.user)
      setIsAuthenticated(true)
      return { success: true }
    } catch (error) {
      console.error('[AuthContext] Login error:', error)
      return { success: false, message: error.message }
    }
  }

  const register = async (username, password) => {
    console.log('[AuthContext] register called - username:', username)
    try {
      // 后端登录时自动注册，所以直接调用登录
      console.log('[AuthContext] Calling API login (auto-register)...')
      const data = await apiLogin({ username, password })
      console.log('[AuthContext] API response:', data)
      setToken(data.access_token)
      setUser(data.user)
      setUserState(data.user)
      setIsAuthenticated(true)
      return { success: true }
    } catch (error) {
      console.error('[AuthContext] Register error:', error)
      return { success: false, message: error.message }
    }
  }

  const logout = () => {
    removeToken()
    removeUser()
    setUserState(null)
    setIsAuthenticated(false)
  }

  const value = {
    user,
    isAuthenticated,
    loading,
    login,
    register,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
