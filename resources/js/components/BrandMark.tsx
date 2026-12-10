import { Crown } from 'lucide-react'
import { usePage } from '@inertiajs/react'
import type { PageProps } from '@/types'
import { cn } from '@/lib/utils'

/**
 * Site brand: the admin-uploaded logo when set, otherwise the crown icon + name.
 * Each call site passes its own box/text classes so the fallback looks unchanged.
 */
export default function BrandMark({
  boxClass = 'h-8 w-8 rounded-xl bg-primary-600',
  iconSize = 16,
  textClass = 'font-bold tracking-tight text-slate-900',
  name = 'HeavenlyMatch',
  logoClass = 'h-8',
  hideText = false,
}: {
  boxClass?: string
  iconSize?: number
  textClass?: string
  name?: string
  logoClass?: string
  hideText?: boolean
}) {
  const logo = usePage<PageProps>().props.branding?.logo_url
  if (logo) {
    return <img src={logo} alt={name} className={cn('w-auto max-w-[180px] object-contain', logoClass)} />
  }
  return (
    <>
      <span className={cn('flex shrink-0 items-center justify-center', boxClass)}>
        <Crown size={iconSize} className="text-white" />
      </span>
      {!hideText && <span className={textClass}>{name}</span>}
    </>
  )
}
