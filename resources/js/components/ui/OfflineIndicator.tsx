import { cn } from '@/lib/utils'
import { WifiOff, RefreshCw } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import React from 'react'

/**
 * Global connectivity banner. Shows when the browser goes offline and actively
 * re-probes with exponential backoff (1s → 30s cap) until connectivity returns,
 * in addition to the native `online`/`offline` events. Renders nothing online.
 */
export function OfflineIndicator({ probeUrl = '/favicon.ico' }: { probeUrl?: string }) {
  const { t } = useTranslation()
  const [offline, setOffline] = React.useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  )
  const [probing, setProbing] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const backoff = React.useRef(1000)

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }

  const probe = React.useCallback(async () => {
    setProbing(true)
    try {
      await fetch(`${probeUrl}?_=${Date.now()}`, { method: 'HEAD', cache: 'no-store' })
      // Success → back online.
      backoff.current = 1000
      setOffline(false)
      setProbing(false)
      clearTimer()
    } catch {
      setProbing(false)
      backoff.current = Math.min(backoff.current * 2, 30000)
      clearTimer()
      timer.current = setTimeout(probe, backoff.current)
    }
  }, [probeUrl])

  React.useEffect(() => {
    const goOffline = () => {
      setOffline(true)
      backoff.current = 1000
      clearTimer()
      timer.current = setTimeout(probe, backoff.current)
    }
    const goOnline = () => {
      setOffline(false)
      clearTimer()
    }
    window.addEventListener('offline', goOffline)
    window.addEventListener('online', goOnline)
    if (typeof navigator !== 'undefined' && !navigator.onLine) goOffline()
    return () => {
      window.removeEventListener('offline', goOffline)
      window.removeEventListener('online', goOnline)
      clearTimer()
    }
  }, [probe])

  if (!offline) return null

  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-[200] flex items-center justify-center gap-3 bg-slate-900 px-4 py-2 text-sm text-white shadow-lg"
    >
      <WifiOff size={16} className="shrink-0 text-primary-400" />
      <span className="font-medium">{probing ? t('common', 'reconnecting') : t('common', 'offline_title')}</span>
      <span className="hidden text-slate-400 sm:inline">{t('common', 'offline_desc')}</span>
      <button
        type="button"
        onClick={() => { backoff.current = 1000; clearTimer(); probe() }}
        disabled={probing}
        className="ml-1 inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold hover:bg-white/20 disabled:opacity-50"
      >
        <RefreshCw size={12} className={cn(probing && 'animate-spin')} /> {t('common', 'retry')}
      </button>
    </div>
  )
}
