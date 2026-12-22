import type { AssistantModel, ChatPayload, ChatResult } from '../types/assistant';

const mockModels: AssistantModel[] = [
  { id: 1, model_id: 'gpt-4o', name: 'GPT-4o', context_length: 128000, is_default: true },
  { id: 2, model_id: 'gpt-4o-mini', name: 'GPT-4o Mini', context_length: 128000, is_default: false },
];

export const mockAssistantService = {
  async getModels(): Promise<AssistantModel[]> {
    await new Promise((resolve) => setTimeout(resolve, 100));
    return [...mockModels];
  },

  async chat(payload: ChatPayload): Promise<ChatResult> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const lastMessage = payload.messages[payload.messages.length - 1]?.content ?? '';
    const model = mockModels.find((item) => item.id === payload.model_id) ?? mockModels[0];

    return {
      content: `这是 Mock 回答。你刚才说：“${lastMessage}”`,
      model_id: model.id,
      model: model.model_id,
      usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 },
      finish_reason: 'stop',
      latency_ms: 300,
      truncated: false,
    };
  },
};
