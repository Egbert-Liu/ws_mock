import { create } from 'zustand';
import type { WsStatus, MessageLog } from '../types';

interface WsState {
  status: WsStatus;
  messages: MessageLog[];
  activeConnectionId: number | null;
  ws: WebSocket | null;
  connect: (url: string, protocols?: string | string[]) => void;
  disconnect: () => void;
  sendMessage: (content: string) => void;
  addMessage: (msg: Omit<MessageLog, 'id' | 'timestamp'>) => void;
  clearMessages: () => void;
  setActiveConnection: (id: number | null) => void;
}

let messageIdCounter = 0;

export const useWsStore = create<WsState>((set, get) => ({
  status: 'disconnected',
  messages: [],
  activeConnectionId: null,
  ws: null,

  connect: (url, protocols) => {
    const { ws } = get();
    if (ws) {
      ws.close();
    }

    set({ status: 'connecting' });

    try {
      const socket = protocols ? new WebSocket(url, protocols) : new WebSocket(url);

      socket.onopen = () => {
        set({ status: 'connected', ws: socket });
        get().addMessage({ type: 'system', content: 'WebSocket 连接成功' });
      };

      socket.onmessage = (event) => {
        get().addMessage({ type: 'receive', content: event.data });
      };

      socket.onclose = () => {
        set({ status: 'disconnected', ws: null });
        get().addMessage({ type: 'system', content: 'WebSocket 连接已关闭' });
      };

      socket.onerror = () => {
        set({ status: 'disconnected', ws: null });
        get().addMessage({ type: 'error', content: 'WebSocket 连接错误' });
      };

      set({ ws: socket });
    } catch (err) {
      set({ status: 'disconnected' });
      get().addMessage({ type: 'error', content: `连接失败: ${err}` });
    }
  },

  disconnect: () => {
    const { ws } = get();
    if (ws) {
      ws.close();
    }
    set({ status: 'disconnected', ws: null });
  },

  sendMessage: (content) => {
    const { ws, status } = get();
    if (ws && status === 'connected') {
      ws.send(content);
      get().addMessage({ type: 'send', content });
    }
  },

  addMessage: (msg) => {
    const newMsg: MessageLog = {
      ...msg,
      id: `msg_${Date.now()}_${++messageIdCounter}`,
      timestamp: Date.now(),
    };
    set((state) => ({ messages: [newMsg, ...state.messages] }));
  },

  clearMessages: () => set({ messages: [] }),
  setActiveConnection: (id) => set({ activeConnectionId: id }),
}));
