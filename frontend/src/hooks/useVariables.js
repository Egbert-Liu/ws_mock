import { useState, useCallback, useRef, useEffect } from 'react'
import { useWebSocket } from '../context/WebSocketContext'

export function useVariables() {
  const { parsedVariables, config, updateConfig, applyVariables } = useWebSocket()
  const [variables, setVariables] = useState(config.globalVariables || {})
  const variablesRef = useRef(config.globalVariables || {})

  // 同步 Context 中的 globalVariables 到本地 state
  useEffect(() => {
    if (config.globalVariables && Object.keys(config.globalVariables).length > 0) {
      setVariables(config.globalVariables)
      variablesRef.current = config.globalVariables
    }
  }, [config.globalVariables])

  const addVariable = useCallback((key, value) => {
    variablesRef.current = { ...variablesRef.current, [key]: value }
    setVariables(variablesRef.current)
    // 直接设置全局变量
    updateConfig({ globalVariables: variablesRef.current })
  }, [updateConfig])

  const addVariables = useCallback((varsObj) => {
    // 合并变量
    const merged = { ...variablesRef.current, ...varsObj }
    variablesRef.current = merged
    setVariables(merged)
    updateConfig({ globalVariables: merged })
  }, [updateConfig])

  const removeVariable = useCallback((key) => {
    delete variablesRef.current[key]
    setVariables({ ...variablesRef.current })
    updateConfig({ globalVariables: { ...variablesRef.current } })
  }, [updateConfig])

  const clearVariables = useCallback(() => {
    variablesRef.current = {}
    setVariables({})
    updateConfig({ globalVariables: {} })
  }, [updateConfig])

  const interpolate = useCallback((template) => {
    return applyVariables(template, { ...parsedVariables, ...variables })
  }, [applyVariables, parsedVariables, variables])

  return {
    variables: { ...parsedVariables, ...variables },
    globalVariables: variables,
    addVariable,
    addVariables,
    removeVariable,
    clearVariables,
    interpolate,
  }
}

export default useVariables
