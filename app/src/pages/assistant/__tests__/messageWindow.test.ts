import { describe, expect, it } from 'vitest'
import { MAX_REQUEST_MESSAGES, toRequestMessages } from '../messageWindow'
import type { ChatMessage } from '@/services/assistant'

function history(count: number): ChatMessage[] {
  return Array.from({ length: count }, (_, index) => ({
    role: index % 2 === 0 ? 'user' : ('assistant' as const),
    content: `m${index}`,
  }))
}

describe('toRequestMessages', () => {
  it('未超过上限时原样返回', () => {
    const messages = history(10)
    expect(toRequestMessages(messages)).toBe(messages)
  })

  it('超过上限时保留最近的消息并丢弃窗口首条的 assistant', () => {
    const messages = history(51)
    const result = toRequestMessages(messages)
    expect(result).toHaveLength(MAX_REQUEST_MESSAGES - 1)
    expect(result[0]).toEqual({ role: 'user', content: 'm2' })
  })

  it('窗口首条为 assistant 时丢弃到首条 user', () => {
    const messages: ChatMessage[] = [
      { role: 'assistant', content: 'a0' },
      { role: 'user', content: 'u1' },
      { role: 'assistant', content: 'a2' },
      { role: 'user', content: 'u3' },
    ]
    const result = toRequestMessages(messages)
    expect(result[0]).toEqual({ role: 'user', content: 'u1' })
  })
})
