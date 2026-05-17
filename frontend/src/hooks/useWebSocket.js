import { useCallback, useEffect, useRef, useState } from 'react'
import { useWebSocket } from '../context/WebSocketContext'

export function useWS() {
  const {
    connected,
    messages,
    parsedVariables,
    config,
    connect,
    disconnect,
    sendMessage,
    clearMessages,
    updateConfig,
    applyVariables,
  } = useWebSocket()

  return {
    connected,
    messages,
    parsedVariables,
    config,
    connect,
    disconnect,
    sendMessage,
    clearMessages,
    updateConfig,
    applyVariables,
  }
}

export default useWS
