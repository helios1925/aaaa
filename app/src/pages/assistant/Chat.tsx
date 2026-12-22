import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Copy, Send, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { assistantService, type AssistantModel, type ChatMessage } from '@/services/assistant';
import { toRequestMessages } from './messageWindow';

const EXAMPLE_PROMPTS = [
  '介绍一下辰光 Agent 平台',
  '帮我写一个 Python 快速排序',
  '解释一下什么是 RBAC',
];

export default function Chat() {
  const [models, setModels] = useState<AssistantModel[]>([]);
  const [modelId, setModelId] = useState<number | undefined>(undefined);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingModels, setLoadingModels] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [truncatedNotice, setTruncatedNotice] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    assistantService
      .getModels()
      .then((list) => {
        if (!active) return;
        setModels(list);
        const preferred = list.find((item) => item.is_default) ?? list[0];
        setModelId(preferred?.id);
      })
      .catch(() => {
        if (active) setError('模型列表加载失败，请稍后重试');
      })
      .finally(() => {
        if (active) setLoadingModels(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages, sending]);

  const currentModel = models.find((item) => item.id === modelId);
  const noModel = !loadingModels && models.length === 0;

  const requestAssistant = async (history: ChatMessage[]) => {
    setSending(true);
    setError(null);
    try {
      const result = await assistantService.chat({
        model_id: modelId,
        messages: toRequestMessages(history),
      });
      if (result.content.trim() === '') {
        setError('模型未返回内容，请重试');
      } else {
        setMessages([...history, { role: 'assistant', content: result.content }]);
      }
      setTruncatedNotice(result.truncated);
    } catch (err) {
      setError(err instanceof Error ? err.message : '模型调用失败，请稍后重试');
    } finally {
      setSending(false);
    }
  };

  const handleSend = () => {
    const content = input.trim();
    if (!content || sending || noModel) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(nextMessages);
    setInput('');
    void requestAssistant(nextMessages);
  };

  const handleRetry = () => {
    if (sending || messages.length === 0) return;
    void requestAssistant(messages);
  };

  const handleClear = () => {
    if (sending) return;
    setMessages([]);
    setError(null);
    setTruncatedNotice(false);
  };

  const handleCopy = async (content: string) => {
    await navigator.clipboard?.writeText(content);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">智能助手</h1>
          <p className="text-muted-foreground">
            当前模型：{currentModel?.name ?? (loadingModels ? '加载中…' : '未选择')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={modelId ? String(modelId) : undefined}
            onValueChange={(value) => setModelId(Number(value))}
            disabled={loadingModels || noModel}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="选择模型" />
            </SelectTrigger>
            <SelectContent>
              {models.map((item) => (
                <SelectItem key={item.id} value={String(item.id)}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            onClick={handleClear}
            disabled={messages.length === 0 || sending}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            清空对话
          </Button>
        </div>
      </div>

      {noModel && (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            尚未配置可用模型，请联系管理员在模型管理中启用
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>对话</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {truncatedNotice && (
            <div className="text-xs text-amber-600">较早的对话已省略</div>
          )}

          <div className="h-[440px] overflow-y-auto space-y-4 p-4 border rounded-lg">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center gap-3 text-center">
                <p className="text-lg font-medium">开始对话吧</p>
                <p className="text-sm text-muted-foreground">
                  选择一个模型，输入你的问题
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {EXAMPLE_PROMPTS.map((prompt) => (
                    <Button
                      key={prompt}
                      variant="outline"
                      size="sm"
                      onClick={() => setInput(prompt)}
                    >
                      {prompt}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${
                    message.role === 'user'
                      ? 'bg-primary text-primary-foreground whitespace-pre-wrap'
                      : 'bg-muted'
                  }`}
                >
                  {message.role === 'user' ? (
                    message.content
                  ) : (
                    <div className="space-y-2">
                      <div className="prose prose-sm max-w-none">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {message.content}
                        </ReactMarkdown>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopy(message.content)}
                      >
                        <Copy className="h-3 w-3 mr-1" />
                        复制
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-lg px-4 py-2 bg-muted text-sm text-muted-foreground">
                  正在生成…
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {error && (
            <div role="alert" className="flex items-center gap-2 text-sm text-red-600">
              <span>{error}</span>
              {messages.length > 0 && messages[messages.length - 1].role === 'user' && (
                <Button variant="outline" size="sm" onClick={handleRetry} disabled={sending}>
                  重试
                </Button>
              )}
            </div>
          )}

          <div className="flex items-end gap-2">
            <Textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === 'Enter' &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  handleSend();
                }
              }}
              placeholder="输入消息，Enter 发送，Shift+Enter 换行"
              rows={3}
              disabled={sending || noModel}
            />
            <Button
              onClick={handleSend}
              disabled={sending || noModel || !input.trim()}
            >
              <Send className="h-4 w-4 mr-2" />
              发送
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
