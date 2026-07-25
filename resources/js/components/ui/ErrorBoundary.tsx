import { AlertTriangle, RotateCcw } from 'lucide-react'
import React from 'react'

interface Props {
  children: React.ReactNode
  /** Custom fallback. Receives the error and a reset callback. */
  fallback?: (error: Error, reset: () => void) => React.ReactNode
  /** Hook for reporting to an error service. */
  onError?: (error: Error, info: React.ErrorInfo) => void
}

interface State {
  error: Error | null
}

/**
 * Catches render/runtime errors in its subtree and shows a recoverable fallback
 * instead of a blank screen. Wrap around risky sections (e.g. a chart, a widget)
 * or the whole app. Reset clears the error so the subtree re-mounts.
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    this.props.onError?.(error, info)
    if (import.meta.env.DEV) console.error('ErrorBoundary caught:', error, info)
  }

  reset = () => this.setState({ error: null })

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    if (this.props.fallback) return this.props.fallback(error, this.reset)

    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400">
          <AlertTriangle size={22} />
        </div>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Something went wrong</p>
        <button
          type="button"
          onClick={this.reset}
          className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <RotateCcw size={14} /> Try again
        </button>
      </div>
    )
  }
}
