import type { ChatMessage } from '@/services/assistant'

/** 单次请求最多携带的消息条数（与后端 ChatRequest 的 max_length 一致）。 */
export const MAX_REQUEST_MESSAGES = 50

/**
 * 取最近 50 条消息作为请求体，并保证首条不是 assistant 消息。
 * 本地渲染仍保留完整历史。
 */
export function toRequestMessages(messages: ChatMessage[]): ChatMessage[] {
  let start = Math.max(0, messages.length - MAX_REQUEST_MESSAGES)
  while (start < messages.length - 1 && messages[start].role !== 'user') {
    start += 1
  }
  return start === 0 ? messages : messages.slice(start)
}
