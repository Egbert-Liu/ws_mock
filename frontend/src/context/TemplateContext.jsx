import { createContext, useContext, useState, useCallback } from 'react'
import { getTemplates } from '../api/templates'

const TemplateContext = createContext(null)

export function TemplateProvider({ children }) {
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(false)
  const [version, setVersion] = useState(0) // 用于触发刷新

  // 加载模板列表
  const loadTemplates = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getTemplates({ page: 1, page_size: 100 })
      setTemplates(res.data || [])
    } catch (e) {
      console.error('加载模板失败:', e)
    } finally {
      setLoading(false)
    }
  }, [])

  // 刷新模板列表（供外部调用）
  const refreshTemplates = useCallback(() => {
    setVersion(v => v + 1)
    loadTemplates()
  }, [loadTemplates])

  const value = {
    templates,
    setTemplates,
    loading,
    version,
    loadTemplates,
    refreshTemplates,
  }

  return (
    <TemplateContext.Provider value={value}>
      {children}
    </TemplateContext.Provider>
  )
}

export function useTemplates() {
  const context = useContext(TemplateContext)
  if (!context) {
    throw new Error('useTemplates must be used within TemplateProvider')
  }
  return context
}
