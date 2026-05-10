import { create } from 'zustand';
import { RoundContext, WebSocketMessage } from '@/types';
import { generateUUID } from '@/utils/variables';

interface RoundState {
  currentRound: RoundContext | null;
  roundHistory: RoundContext[];
  maxHistorySize: number;  // 最多保存多少轮历史
  
  // 开始新轮次
  startRound: (triggerMessage?: WebSocketMessage) => RoundContext;
  
  // 更新当前轮次的解析变量
  updateParsedVariables: (variables: Record<string, unknown>) => void;
  
  // 结束当前轮次并保存到历史
  endRound: () => void;
  
  // 获取轮次上下文（用于模板替换）
  getRoundContext: () => {
    round: RoundContext | null;
    roundHistory: RoundContext[];
  } | null;
  
  // 清除所有轮次记录
  clearAll: () => void;
  
  // 设置历史记录数量上限
  setMaxHistorySize: (size: number) => void;
}

export const useRoundStore = create<RoundState>((set, get) => ({
  currentRound: null,
  roundHistory: [],
  maxHistorySize: 50,

  startRound: (triggerMessage?: WebSocketMessage) => {
    const { roundHistory } = get();
    const newCount = roundHistory.length + 1;
    
    const newRound: RoundContext = {
      id: generateUUID(),
      count: newCount,
      timestamp: new Date().toISOString(),
      startMessage: triggerMessage || null,
      parsedVariables: {},
    };
    
    set({ currentRound: newRound });
    return newRound;
  },

  updateParsedVariables: (variables: Record<string, unknown>) => {
    const { currentRound } = get();
    if (!currentRound) return;
    
    set({
      currentRound: {
        ...currentRound,
        parsedVariables: {
          ...currentRound.parsedVariables,
          ...variables,
        },
      },
    });
  },

  endRound: () => {
    const { currentRound, roundHistory, maxHistorySize } = get();
    if (!currentRound) return;
    
    // 添加到历史记录
    const newHistory = [...roundHistory, currentRound];
    
    // 如果超过上限，移除最早的记录
    const trimmedHistory = newHistory.length > maxHistorySize
      ? newHistory.slice(-maxHistorySize)
      : newHistory;
    
    set({
      currentRound: null,
      roundHistory: trimmedHistory,
    });
  },

  getRoundContext: () => {
    const { currentRound, roundHistory } = get();
    if (!currentRound) return null;
    return { round: currentRound, roundHistory };
  },

  clearAll: () => {
    set({
      currentRound: null,
      roundHistory: [],
    });
  },

  setMaxHistorySize: (size: number) => {
    set({ maxHistorySize: Math.max(1, Math.min(size, 100)) });
  },
}));
