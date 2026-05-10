import React, { createContext, useContext, useState, useCallback, useRef } from 'react'
import { useAuth } from './AuthContext'
import { evaluateRule, extractVariablesFromResponse, replaceVariables } from '../utils'

const WsContext = createContext(null)

export function WsProvider({ children }) {
  const { user } = useAuth()
  const [ws, setWs] = useState(null)
  const [status, setStatus] = useState('disconnected')
  const [messages, setMessages] = useState([])
  const [paused, setPaused] = useState(false)
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(true)
  const [autoVariables, setAutoVariables] = useState({})
  const [currentRound, setCurrentRound] = useState(0)
  const [roundVariables, setRoundVariables] = useState({})
  const pendingMessagesRef = useRef([])
  const wsRef = useRef(null)
  const heartbeatTimerRef = useRef(null)
  const reconnectTimerRef = useRef(null)
  const responseRulesRef = useRef([])
  const roundRef = useRef(0)

  const addMessage = useCallback((msg) => {
    const enriched = { ...msg, id: Date.now() + Math.random(), timestamp: Date.now(), round: roundRef.current }
    setMessages((prev) => [...prev, enriched])
  }, [])

  const handleAutoResponse = useCallback((messageStr) => {
    if (!autoReplyEnabled) return
    
    const rules = responseRulesRef.current
    if (!rules || rules.length === 0) return

    for (const rule of rules) {
      if (evaluateRule(rule, messageStr)) {
        const extractedVars = extractVariablesFromResponse(messageStr, rule.extractions || [])
        
        setAutoVariables((prev) => {
          const updated = { ...prev, ...extractedVars }
          return updated
        })

        setRoundVariables((prev) => ({
          ...prev,
          [roundRef.current]: { ...(prev[roundRef.current] || {}), ...extractedVars }
        }))

        if (rule.replyTemplate) {
          setAutoVariables((currentVars) => {
            const allVars = { ...currentVars, ...extractedVars }
            const reply = replaceVariables(rule.replyTemplate, allVars)
            
            if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
              wsRef.current.send(reply)
              addMessage({ type: 'sent', direction: 'send', content: reply, rule: rule.name, auto: true })
            }
            return allVars
          })
        }
        break
      }
    }
  }, [addMessage, autoReplyEnabled])

  const connect = useCallback((config, responseRules = []) => {
    if (wsRef.current) {
      wsRef.current.close()
    }

    responseRulesRef.current = responseRules
    setAutoVariables({})
    setCurrentRound(0)
    setRoundVariables({})
    roundRef.current = 0
    setAutoReplyEnabled(true)

    setStatus('connecting')
    try {
      const socket = new WebSocket(config.url)

      socket.onopen = () => {
        setStatus('connected')
        wsRef.current = socket
        setWs(socket)
        addMessage({ type: 'system', direction: 'system', content: '连接已建立' })

        if (config.authMessage) {
          socket.send(config.authMessage)
          addMessage({ type: 'sent', direction: 'send', content: config.authMessage })
        }

        if (config.heartbeatInterval > 0 && config.heartbeatMessage) {
          heartbeatTimerRef.current = setInterval(() => {
            if (socket.readyState === WebSocket.OPEN) {
              socket.send(config.heartbeatMessage)
              addMessage({ type: 'heartbeat', direction: 'send', content: config.heartbeatMessage })
            }
          }, config.heartbeatInterval * 1000)
        }
      }

      socket.onmessage = (event) => {
        const data = event.data
        addMessage({ type: 'received', direction: 'recv', content: data })
        handleAutoResponse(data)
      }

      socket.onclose = (event) => {
        setStatus('disconnected')
        setWs(null)
        wsRef.current = null
        if (heartbeatTimerRef.current) {
          clearInterval(heartbeatTimerRef.current)
          heartbeatTimerRef.current = null
        }
        addMessage({ type: 'system', direction: 'system', content: `连接已关闭 (code: ${event.code})` })
      }

      socket.onerror = () => {
        setStatus('error')
        addMessage({ type: 'error', direction: 'system', content: '连接发生错误' })
      }
    } catch (err) {
      setStatus('error')
      addMessage({ type: 'error', direction: 'system', content: `连接失败: ${err.message}` })
    }
  }, [addMessage, handleAutoResponse])

  const sendMessage = useCallback((content) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      roundRef.current += 1
      setCurrentRound(roundRef.current)
      wsRef.current.send(content)
      addMessage({ type: 'sent', direction: 'send', content, round: roundRef.current })
      return true
    }
    addMessage({ type: 'error', direction: 'system', content: '发送失败：未连接' })
    return false
  }, [addMessage])

  const updateResponseRules = useCallback((rules) => {
    responseRulesRef.current = rules
  }, [])

  const disconnect = useCallback(() => {
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current)
      heartbeatTimerRef.current = null
    }
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current)
      reconnectTimerRef.current = null
    }
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    setWs(null)
    setStatus('disconnected')
  }, [])

  const clearMessages = useCallback(() => {
    setMessages([])
    roundRef.current = 0
    setCurrentRound(0)
    setAutoVariables({})
    setRoundVariables({})
  }, [])

  const resetRound = useCallback(() => {
    roundRef.current = 0
    setCurrentRound(0)
    setRoundVariables({})
  }, [])

  const togglePause = useCallback(() => {
    setPaused((p) => !p)
  }, [])

  const stopAutoReply = useCallback(() => {
    setAutoReplyEnabled(false)
    addMessage({ type: 'system', direction: 'system', content: '已停止自动回复' })
  }, [addMessage])

  const resumeAutoReply = useCallback(() => {
    setAutoReplyEnabled(true)
    addMessage({ type: 'system', direction: 'system', content: '已恢复自动回复' })
  }, [addMessage])

  return (
    <WsContext.Provider
      value={{
        ws,
        status,
        messages,
        paused,
        autoVariables,
        autoReplyEnabled,
        currentRound,
        roundVariables,
        setAutoVariables,
        connect,
        disconnect,
        sendMessage,
        clearMessages,
        togglePause,
        updateResponseRules,
        resetRound,
        stopAutoReply,
        resumeAutoReply,
      }}
    >
      {children}
    </WsContext.Provider>
  )
}

export function useWs() {
  const ctx = useContext(WsContext)
  if (!ctx) throw new Error('useWs must be used within WsProvider')
  return ctx
}
