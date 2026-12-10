import { apiClient } from './client';
import { AIPlanResponse, AIClarifyRequest, AIClarifyResponse, ApiSuccess, AIPlanData} from './types';

// Время ожидания ответа от AI может быть дольше, чем у обычного API, поэтому устанавливаем таймаут в 2 минуты.
const AI_TIMEOUT_MS = 1200_000; // 2 минуты

export const aiApi = {
  // AI-помощь по существующей цели
  generatePlan: (data: { goalId: number; prompt: string }) =>
    apiClient.post<ApiSuccess<AIPlanData>>('/api/v1/goals/ai-help', data, {
      timeout: AI_TIMEOUT_MS,
    }),

  // разложение новой цели на этапы
  decomposeGoal: (goalData: any) =>
    apiClient.post('/api/v1/goals/ai-decompose', goalData, {
      timeout: AI_TIMEOUT_MS,
    }),

  // уточнения
  clarifyPlan: (data: AIClarifyRequest) =>
    apiClient.post<AIClarifyResponse>('/api/v1/ai/plan/clarify', data, {
      timeout: AI_TIMEOUT_MS,
    }),
}; 
