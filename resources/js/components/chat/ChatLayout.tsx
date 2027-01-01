import { cn } from '@/lib/utils'

/**
 * Split-view chat shell. Desktop shows the sidebar and thread side by side;
 * mobile shows one at a time (sidebar when no conversation is active, the
 * thread otherwise).
 */
export function ChatLayout({
  sidebar,
  children,
  hasActive,
}: {
  sidebar: React.ReactNode
  children: React.ReactNode
  hasActive: boolean
}) {
  return (
    <div className="flex h-[calc(100dvh-10rem)] lg:h-[calc(100vh-8rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      <aside
        className={cn(
          'w-full flex-col md:flex md:w-80 md:shrink-0 md:border-r md:border-slate-200',
          hasActive ? 'hidden md:flex' : 'flex',
        )}
      >
        {sidebar}
      </aside>
      <section className={cn('min-w-0 flex-1 flex-col', hasActive ? 'flex' : 'hidden md:flex')}>
        {children}
      </section>
    </div>
  )
}
