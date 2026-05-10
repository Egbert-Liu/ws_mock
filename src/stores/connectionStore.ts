import { create } from 'zustand';
import { ConnectionConfig, HeartbeatConfig, MessageTemplate, ResponseRule, WebSocketMessage } from '@/types';
import { findMatchingRule } from '@/utils/conditionMatcher';
import { replaceVariables, extractAvailableVariables } from '@/utils/variables';
import { loadResponseRules as dbLoadRules, saveResponseRules as dbSaveRules } from '@/utils/database';
import { useAuthStore } from './authStore';
import { useLogStore } from './logStore';
import { useRoundStore } from './roundStore';

interface ConnectionState {
  isConnected: boolean;
  isConnecting: boolean;
  connectionError: string | null;
  ws: WebSocket | null;
  config: ConnectionConfig;
  heartbeat: HeartbeatConfig;
  messageTemplate: MessageTemplate;
  responseRules: ResponseRule[];
  heartbeatTimer: number | null;
  connect: () => void;
  disconnect: () => void;
  setConfig: (config: Partial<ConnectionConfig>) => void;
  setHeartbeat: (heartbeat: Partial<HeartbeatConfig>) => void;
  setMessageTemplate: (template: MessageTemplate) => void;
  loadResponseRules: () => Promise<void>;
  saveResponseRules: () => Promise<void>;
  addResponseRule: (rule: ResponseRule) => void;
  updateResponseRule: (id: string, rule: Partial<ResponseRule>) => void;
  removeResponseRule: (id: string) => void;
  sendMessage: (message: unknown) => void;
  handleMessage: (event: MessageEvent) => void;
}

const defaultConfig: ConnectionConfig = {
  wsUrl: 'ws://localhost:8080',
  timeout: 30,
  authToken: '',
};

const defaultHeartbeat: HeartbeatConfig = {
  enabled: true,
  interval: 30,
  content: '{"type":"ping"}',
};

const defaultTemplate: MessageTemplate = {
  type: 'user.message',
  data: {
    text: 'Hello',
    timestamp: '${timestamp}',
  },
};

export const useConnectionStore = create<ConnectionState>((set, get) => ({
  isConnected: false,
  isConnecting: false,
  connectionError: null,
  ws: null,
  config: defaultConfig,
  heartbeat: defaultHeartbeat,
  messageTemplate: defaultTemplate,
  responseRules: [],
  heartbeatTimer: null,

  connect: () => {
    const { config } = get();
    set({ isConnecting: true, connectionError: null });

    try {
      const ws = new WebSocket(config.wsUrl);

      const timeout = setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          ws.close();
          set({
            isConnecting: false,
            connectionError: '连接超时',
          });
        }
      }, config.timeout * 1000);

      ws.onopen = () => {
        clearTimeout(timeout);
        set({
          isConnected: true,
          isConnecting: false,
          ws,
          connectionError: null,
        });

        const { heartbeat } = get();
        if (heartbeat.enabled) {
          const timer = window.setInterval(() => {
            const { ws: currentWs } = get();
            if (currentWs?.readyState === WebSocket.OPEN) {
              try {
                currentWs.send(heartbeat.content);
              } catch (e) {
                console.error('Heartbeat send error:', e);
              }
            }
          }, heartbeat.interval * 1000);
          set({ heartbeatTimer: timer });
        }
      };

      ws.onerror = () => {
        clearTimeout(timeout);
        set({
          isConnecting: false,
          connectionError: 'WebSocket连接错误',
        });
      };

      ws.onclose = () => {
        clearTimeout(timeout);
        const { heartbeatTimer } = get();
        if (heartbeatTimer) {
          clearInterval(heartbeatTimer);
        }
        set({
          isConnected: false,
          isConnecting: false,
          ws: null,
          heartbeatTimer: null,
        });
      };

      ws.onmessage = (event) => {
        get().handleMessage(event);
      };
    } catch (error) {
      set({
        isConnecting: false,
        connectionError: '连接失败',
      });
    }
  },

  disconnect: () => {
    const { ws, heartbeatTimer } = get();
    if (ws) {
      ws.close();
    }
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
    }
    set({
      isConnected: false,
      isConnecting: false,
      ws: null,
      heartbeatTimer: null,
    });
  },

  setConfig: (config) => {
    set((state) => ({
      config: { ...state.config, ...config },
    }));
  },

  setHeartbeat: (heartbeat) => {
    set((state) => ({
      heartbeat: { ...state.heartbeat, ...heartbeat },
    }));
  },

  setMessageTemplate: (template) => {
    set({ messageTemplate: template });
  },

  loadResponseRules: async () => {
    const employeeId = useAuthStore.getState().employeeId;
    if (!employeeId) return;
    
    try {
      const rules = await dbLoadRules(employeeId);
      set({ responseRules: rules as ResponseRule[] });
    } catch (e) {
      console.error('Failed to load response rules:', e);
    }
  },

  saveResponseRules: async () => {
    const employeeId = useAuthStore.getState().employeeId;
    if (!employeeId) return;
    
    const { responseRules } = get();
    try {
      await dbSaveRules(employeeId, responseRules);
    } catch (e) {
      console.error('Failed to save response rules:', e);
    }
  },

  addResponseRule: (rule) => {
    set((state) => ({
      responseRules: [...state.responseRules, rule],
    }));
    // Save to database
    get().saveResponseRules();
  },

  updateResponseRule: (id, updates) => {
    set((state) => ({
      responseRules: state.responseRules.map((rule) =>
        rule.id === id ? { ...rule, ...updates } : rule
      ),
    }));
    // Save to database
    get().saveResponseRules();
  },

  removeResponseRule: (id) => {
    set((state) => ({
      responseRules: state.responseRules.filter((rule) => rule.id !== id),
    }));
    // Save to database
    get().saveResponseRules();
  },

  sendMessage: (message) => {
    const { ws, isConnected } = get();
    if (ws && isConnected) {
      const messageStr = typeof message === 'string' ? message : JSON.stringify(message);
      ws.send(messageStr);
    }
  },

  handleMessage: (event: MessageEvent) => {
    try {
      // Parse received message
      let messageData: WebSocketMessage;
      try {
        messageData = JSON.parse(event.data);
      } catch {
        messageData = { raw: event.data } as WebSocketMessage;
      }

      // Add to log
      useLogStore.getState().addLog({
        direction: 'receive',
        type: 'message',
        content: messageData,
        raw: event.data,
      });

      // Find matching response rule
      const { responseRules, ws, isConnected } = get();
      const matchedRule = findMatchingRule(messageData, responseRules);

      if (matchedRule && ws && isConnected) {
        // Extract available variables from the received message
        const availableVars = extractAvailableVariables(messageData);
        
        // Start a new round
        const roundStore = useRoundStore.getState();
        roundStore.startRound(messageData);
        
        // Update round with extracted variables
        roundStore.updateParsedVariables(availableVars);
        
        // Get round context for template replacement
        const roundContext = roundStore.getRoundContext();
        
        // Replace variables in response template with round context
        const responseContent = replaceVariables(
          JSON.stringify(matchedRule.responseTemplate),
          {
            receivedMessage: messageData as Record<string, unknown>,
            parsedVariables: availableVars as Record<string, unknown>,
            round: roundContext?.round ?? undefined,
            roundHistory: roundContext?.roundHistory,
          }
        ) as string;
        
        // Send the response
        const responseMessage = JSON.parse(responseContent) as Record<string, unknown>;
        ws.send(JSON.stringify(responseMessage));

        // Log the sent response
        useLogStore.getState().addLog({
          direction: 'send',
          type: 'message',
          content: responseMessage,
          raw: JSON.stringify(responseMessage),
        });
        
        // End the round
        roundStore.endRound();
      }
    } catch (error) {
      console.error('Error handling message:', error);
    }
  },
}));
