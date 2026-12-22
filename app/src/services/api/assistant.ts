import { apiClient } from './client';
import type { AssistantModel, ChatPayload, ChatResult } from '../types/assistant';

export const apiAssistantService = {
  async getModels(): Promise<AssistantModel[]> {
    return apiClient.get<AssistantModel[]>('/assistant/models');
  },

  async chat(payload: ChatPayload): Promise<ChatResult> {
    return apiClient.post<ChatResult>('/assistant/chat', payload);
  },
};
