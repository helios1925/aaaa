import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import Chat from '../Chat'
import { assistantService } from '@/services/assistant'

vi.mock('@/services/assistant', () => ({
  assistantService: {
    getModels: vi.fn(),
    chat: vi.fn(),
  },
}))

const models = [
  { id: 1, model_id: 'gpt-4o', name: 'GPT-4o', context_length: 128000, is_default: true },
  { id: 2, model_id: 'gpt-4o-mini', name: 'GPT-4o Mini', context_length: 128000, is_default: false },
]

const answer = {
  content: '这是助手的回答',
  model_id: 1,
  model: 'gpt-4o',
  usage: { prompt_tokens: 1, completion_tokens: 2, total_tokens: 3 },
  finish_reason: 'stop',
  latency_ms: 120,
  truncated: false,
}

beforeEach(() => {
  vi.mocked(assistantService.getModels).mockResolvedValue(models)
  vi.mocked(assistantService.chat).mockResolvedValue(answer)
})

describe('智能助手页面', () => {
  it('加载模型并展示空态引导', async () => {
    render(<Chat />)

    expect(await screen.findByText('GPT-4o')).toBeTruthy()
    expect(screen.getByText('开始对话吧')).toBeTruthy()
  })

  it('发送消息后展示用户消息与助手回答', async () => {
    render(<Chat />)
    await screen.findByText('GPT-4o')

    fireEvent.change(screen.getByPlaceholderText(/输入消息/), {
      target: { value: '你好' },
    })
    fireEvent.click(screen.getByRole('button', { name: '发送' }))

    expect(screen.getByText('你好')).toBeTruthy()
    expect(await screen.findByText('这是助手的回答')).toBeTruthy()
    expect(assistantService.chat).toHaveBeenCalledWith({
      model_id: 1,
      messages: [{ role: 'user', content: '你好' }],
    })
  })

  it('服务失败时展示错误提示并保留用户消息', async () => {
    vi.mocked(assistantService.chat).mockRejectedValue(new Error('模型调用失败，请稍后重试'))
    render(<Chat />)
    await screen.findByText('GPT-4o')

    fireEvent.change(screen.getByPlaceholderText(/输入消息/), {
      target: { value: '你好' },
    })
    fireEvent.click(screen.getByRole('button', { name: '发送' }))

    expect(await screen.findByText('模型调用失败，请稍后重试')).toBeTruthy()
    expect(screen.getByText('你好')).toBeTruthy()
  })

  it('点击清空后回到空态', async () => {
    render(<Chat />)
    await screen.findByText('GPT-4o')
    fireEvent.change(screen.getByPlaceholderText(/输入消息/), {
      target: { value: '你好' },
    })
    fireEvent.click(screen.getByRole('button', { name: '发送' }))
    await screen.findByText('这是助手的回答')

    fireEvent.click(screen.getByRole('button', { name: '清空对话' }))

    await waitFor(() => {
      expect(screen.getByText('开始对话吧')).toBeTruthy()
    })
  })

  it('上游返回空内容时提示重试且不插入空回答', async () => {
    vi.mocked(assistantService.chat).mockResolvedValue({ ...answer, content: '' })
    render(<Chat />)
    await screen.findByText('GPT-4o')

    fireEvent.change(screen.getByPlaceholderText(/输入消息/), {
      target: { value: '你好' },
    })
    fireEvent.click(screen.getByRole('button', { name: '发送' }))

    expect(await screen.findByText('模型未返回内容，请重试')).toBeTruthy()
    expect(screen.getByText('你好')).toBeTruthy()
  })

  it('无可用模型时禁用输入并提示', async () => {
    vi.mocked(assistantService.getModels).mockResolvedValue([])
    render(<Chat />)

    expect(
      await screen.findByText('尚未配置可用模型，请联系管理员在模型管理中启用'),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: '发送' })).toHaveProperty('disabled', true)
  })

  it('发送中禁用输入与发送按钮', async () => {
    let resolveChat: (value: typeof answer) => void = () => {}
    vi.mocked(assistantService.chat).mockReturnValue(
      new Promise((resolve) => {
        resolveChat = resolve
      }),
    )
    render(<Chat />)
    await screen.findByText('GPT-4o')

    const input = screen.getByPlaceholderText(/输入消息/) as HTMLTextAreaElement
    fireEvent.change(input, { target: { value: '你好' } })
    fireEvent.click(screen.getByRole('button', { name: '发送' }))

    expect(input.disabled).toBe(true)
    expect(screen.getByRole('button', { name: '发送' })).toHaveProperty('disabled', true)

    resolveChat(answer)
    expect(await screen.findByText('这是助手的回答')).toBeTruthy()
    expect(input.disabled).toBe(false)
  })

  it('失败后可点击重试且不重复追加用户消息', async () => {
    vi.mocked(assistantService.chat)
      .mockRejectedValueOnce(new Error('模型调用失败，请稍后重试'))
      .mockResolvedValueOnce(answer)
    render(<Chat />)
    await screen.findByText('GPT-4o')

    fireEvent.change(screen.getByPlaceholderText(/输入消息/), {
      target: { value: '你好' },
    })
    fireEvent.click(screen.getByRole('button', { name: '发送' }))
    await screen.findByText('模型调用失败，请稍后重试')

    fireEvent.click(screen.getByRole('button', { name: '重试' }))

    expect(await screen.findByText('这是助手的回答')).toBeTruthy()
    expect(vi.mocked(assistantService.chat)).toHaveBeenCalledTimes(2)
    expect(vi.mocked(assistantService.chat).mock.calls[1][0].messages).toEqual([
      { role: 'user', content: '你好' },
    ])
  })

  it('裁剪发生时展示一次性提示', async () => {
    vi.mocked(assistantService.chat).mockResolvedValue({ ...answer, truncated: true })
    render(<Chat />)
    await screen.findByText('GPT-4o')

    fireEvent.change(screen.getByPlaceholderText(/输入消息/), {
      target: { value: '你好' },
    })
    fireEvent.click(screen.getByRole('button', { name: '发送' }))

    expect(await screen.findByText('较早的对话已省略')).toBeTruthy()
  })

  it('助手回答按 Markdown 渲染', async () => {
    vi.mocked(assistantService.chat).mockResolvedValue({
      ...answer,
      content: '**加粗内容**',
    })
    render(<Chat />)
    await screen.findByText('GPT-4o')

    fireEvent.change(screen.getByPlaceholderText(/输入消息/), {
      target: { value: '你好' },
    })
    fireEvent.click(screen.getByRole('button', { name: '发送' }))

    const strong = await screen.findByText('加粗内容')
    expect(strong.tagName).toBe('STRONG')
  })
})
