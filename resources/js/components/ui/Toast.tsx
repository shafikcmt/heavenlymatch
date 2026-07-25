import * as ToastPrimitive from '@radix-ui/react-toast'
import { usePage } from '@inertiajs/react'
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PageProps } from '@/types'
import React from 'react'

/** Most recent toasts kept on screen; older ones are pushed off the top. */
const MAX_TOASTS = 3

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface ToastOptions {
  title: string
  description?: string
  type?: ToastType
  /** Auto-dismiss delay in ms. Defaults to 5000. */
  duration?: number
}

interface ToastItem extends Required<Pick<ToastOptions, 'title' | 'type' | 'duration'>> {
  id: number
  description?: string
}

interface ToastContextValue {
  toast: (opts: ToastOptions) => void
  success: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
  info: (title: string, description?: string) => void
  warning: (title: string, description?: string) => void
}

const ToastContext = React.createContext<ToastContextValue | null>(null)

/** Access the toast API. Must be used under <ToastProvider>. */
export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within <ToastProvider>')
  return ctx
}

const typeConfig: Record<
  ToastType,
  { icon: React.ReactNode; accent: string; bar: string }
> = {
  success: { icon: <CheckCircle2 size={20} />, accent: 'text-emerald-600', bar: 'bg-emerald-500' },
  error:   { icon: <XCircle size={20} />,      accent: 'text-primary-600', bar: 'bg-primary-500' },
  info:    { icon: <Info size={20} />,         accent: 'text-blue-600',    bar: 'bg-blue-500' },
  warning: { icon: <AlertTriangle size={20} />, accent: 'text-amber-600',  bar: 'bg-amber-500' },
}

let idSeq = 0

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([])

  const remove = React.useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const push = React.useCallback((opts: ToastOptions) => {
    const item: ToastItem = {
      id: ++idSeq,
      title: opts.title,
      description: opts.description,
      type: opts.type ?? 'info',
      duration: opts.duration ?? 5000,
    }
    // Cap the stack — appending keeps the newest nearest the corner and drops
    // the oldest off the far end ("new ones push old up").
    setToasts((prev) => [...prev, item].slice(-MAX_TOASTS))
  }, [])

  const api = React.useMemo<ToastContextValue>(
    () => ({
      toast: push,
      success: (title, description) => push({ title, description, type: 'success' }),
      error: (title, description) => push({ title, description, type: 'error' }),
      info: (title, description) => push({ title, description, type: 'info' }),
      warning: (title, description) => push({ title, description, type: 'warning' }),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={api}>
      <ToastPrimitive.Provider swipeDirection="right" duration={5000}>
        {children}
        {toasts.map((t) => {
          const cfg = typeConfig[t.type]
          return (
            <ToastPrimitive.Root
              key={t.id}
              duration={t.duration}
              onOpenChange={(open) => !open && remove(t.id)}
              className={cn(
                'toast-root group pointer-events-auto relative w-full overflow-hidden rounded-xl border border-slate-100 bg-white shadow-lg',
              )}
            >
              <div className="flex items-start gap-3 p-4 pr-10">
                <span className={cn('mt-0.5 shrink-0', cfg.accent)}>{cfg.icon}</span>
                <div className="min-w-0 flex-1">
                  <ToastPrimitive.Title className="text-sm font-semibold text-slate-900">
                    {t.title}
                  </ToastPrimitive.Title>
                  {t.description && (
                    <ToastPrimitive.Description className="mt-0.5 text-sm text-slate-500">
                      {t.description}
                    </ToastPrimitive.Description>
                  )}
                </div>
              </div>
              <ToastPrimitive.Close
                aria-label="Dismiss"
                className="absolute right-2 top-2 rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={16} />
              </ToastPrimitive.Close>
              {/* Auto-dismiss progress bar */}
              <div className="absolute inset-x-0 bottom-0 h-1 bg-slate-100">
                <div
                  className={cn('h-full origin-left', cfg.bar)}
                  style={{ animation: `toast-progress ${t.duration}ms linear forwards` }}
                />
              </div>
            </ToastPrimitive.Root>
          )
        })}
        <ToastPrimitive.Viewport
          className={cn(
            'fixed z-[100] flex max-h-screen w-full flex-col gap-3 p-4 outline-none',
            // Top on mobile, bottom-right on desktop.
            'top-0 left-1/2 -translate-x-1/2 sm:left-auto sm:right-0 sm:top-auto sm:bottom-0 sm:translate-x-0 sm:max-w-sm',
          )}
        />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  )
}

/**
 * Bridges server-driven Inertia flash messages (success/error/warning/info) to
 * toasts. Mount once, under <ToastProvider>. This is what surfaces auth actions,
 * form submissions and payment-status updates as toasts — anything that sets a
 * flash message. Deduped so the same flash never fires twice.
 */
export function FlashToaster() {
  const { flash } = usePage<PageProps>().props
  const { toast } = useToast()
  const seen = React.useRef('')

  React.useEffect(() => {
    const entries = (['success', 'error', 'warning', 'info'] as const)
      .map((k) => [k, flash?.[k]] as const)
      .filter((e): e is readonly [ToastType, string] => Boolean(e[1]))

    if (entries.length === 0) return

    const signature = entries.map(([k, v]) => `${k}:${v}`).join('|')
    if (signature === seen.current) return
    seen.current = signature

    for (const [type, message] of entries) {
      toast({ type, title: message })
    }
  }, [flash, toast])

  return null
}
