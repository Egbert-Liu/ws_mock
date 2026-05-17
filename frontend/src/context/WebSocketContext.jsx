import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react'

const WebSocketContext = createContext(null)

export function WebSocketProvider({ children }) {
  const [connected, setConnected] = useState(false)
  const [messages, setMessages] = useState([])
  const [parsedVariables, setParsedVariables] = useState({})
  const wsRef = useRef(null)
  const reconnectTimerRef = useRef(null)
  const clearedMessagesRef = useRef([])  // 保存被清空的消息
  const [config, setConfig] = useState({
    url: '',
    auth: null,
    heartbeat: null,
    selectedTemplate: null,
    selectedRule: null,
    selectedStrategy: null,
    globalVariables: {},
  })

  const connect = useCallback((url, options = {}) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.close()
    }

    // 直接连接用户指定的 WebSocket 地址
    const wsUrl = url

    const ws = new WebSocket(wsUrl)

    ws.onopen = () => {
      setConnected(true)
      if (options.auth) {
        ws.send(JSON.stringify({ type: 'auth', ...options.auth }))
      }
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'message') {
          setMessages((prev) => [...prev, {
            id: Date.now(),
            content: data.content,
            direction: data.direction || 'receive',
            timestamp: data.timestamp || new Date().toISOString(),
            connectionName: data.connectionName || 'Unknown',
          }])
          if (data.parsedVariables) {
            setParsedVariables((prev) => ({ ...prev, ...data.parsedVariables }))
          }
        }
      } catch (e) {
        setMessages((prev) => [...prev, {
          id: Date.now(),
          content: event.data,
          direction: 'receive',
          timestamp: new Date().toISOString(),
          connectionName: 'Unknown',
        }])
      }
    }

    ws.onerror = (error) => {
      console.error('WebSocket error:', error)
    }

    ws.onclose = () => {
      setConnected(false)
    }

    wsRef.current = ws

    if (options.heartbeat) {
      const heartbeatInterval = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'heartbeat', ...options.heartbeat }))
        }
      }, options.heartbeat.interval || 30000)
      return () => clearInterval(heartbeatInterval)
    }
  }, [])

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current)
    }
  }, [])

  const sendMessage = useCallback((content, connectionName = 'Default') => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      const message = {
        type: 'message',
        content,
        connectionName,
        timestamp: new Date().toISOString(),
      }
      wsRef.current.send(JSON.stringify(message))
      setMessages((prev) => [...prev, {
        id: Date.now(),
        content,
        direction: 'send',
        timestamp: message.timestamp,
        connectionName,
      }])
    }
  }, [])

  const clearMessages = useCallback(() => {
    // 备份当前消息
    clearedMessagesRef.current = [...messages]
    setMessages([])
  }, [messages])

  const restoreMessages = useCallback(() => {
    // 恢复被清空的消息
    if (clearedMessagesRef.current.length > 0) {
      setMessages(clearedMessagesRef.current)
      clearedMessagesRef.current = []
      return true
    }
    return false
  }, [])

  const updateConfig = useCallback((newConfig) => {
    setConfig((prev) => ({ ...prev, ...newConfig }))
  }, [])

  const applyVariables = useCallback((template, variables) => {
    let result = template
    Object.entries(variables).forEach(([key, value]) => {
      result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value)
    })
    return result
  }, [])

  const value = {
    connected,
    messages,
    parsedVariables,
    config,
    connect,
    disconnect,
    sendMessage,
    clearMessages,
    restoreMessages,
    updateConfig,
    applyVariables,
  }

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  )
}

export function useWebSocket() {
  const context = useContext(WebSocketContext)
  if (!context) {
    throw new Error('useWebSocket must be used within WebSocketProvider')
  }
  return context
}
