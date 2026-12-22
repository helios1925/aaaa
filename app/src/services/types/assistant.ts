export interface AssistantModel {
  id: number
  model_id: string
  name: string
  context_length: number
  is_default: boolean
}

export type ChatRole = 'user' | 'assistant'

export interface ChatMessage {
  role: ChatRole
  content: string
}

export interface ChatUsage {
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
}

export interface ChatResult {
  content: string
  model_id: number | null
  model: string
  usage: ChatUsage | null
  finish_reason: string | null
  latency_ms: number
  truncated: boolean
}

export interface ChatPayload {
  model_id?: number
  messages: ChatMessage[]
}
