import { useEffect, useRef, useState } from 'react'
import { ShieldAlert, X } from 'lucide-react'

import { API_FORBIDDEN_EVENT } from '@/services/api/events'

interface ForbiddenDetail {
  message?: string
}

/**
 * 监听 API 层抛出的 403 事件，在页面右下角提示“无权限执行此操作”。
 * 403 只提示，不清空登录态、不跳转登录页。
 */
export default function ForbiddenToast() {
  const [message, setMessage] = useState<string | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<ForbiddenDetail>).detail
      setMessage(detail?.message || '无权限执行此操作')
      if (timerRef.current) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setMessage(null), 3200)
    }
    window.addEventListener(API_FORBIDDEN_EVENT, handler)
    return () => {
      window.removeEventListener(API_FORBIDDEN_EVENT, handler)
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  if (!message) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-[100] flex max-w-sm items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 shadow-lg"
    >
      <ShieldAlert className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" />
      <div className="flex-1">
        <p className="text-sm font-medium text-amber-900">无权限执行此操作</p>
        <p className="mt-1 text-xs text-amber-700">{message}</p>
      </div>
      <button
        type="button"
        onClick={() => setMessage(null)}
        className="text-amber-600 transition-colors hover:text-amber-800"
        aria-label="关闭提示"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
