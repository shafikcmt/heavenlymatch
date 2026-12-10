import { usePage } from '@inertiajs/react'
import type { PageProps } from '@/types'
import { cn } from '@/lib/utils'

const DEFAULTS = {
  horizontal: '/images/brand/logo-horizontal.png',
  tagline: '/images/brand/logo-tagline.png',
  stacked: '/images/brand/logo-stacked.png',
} as const

/**
 * Site logo. Uses the logo uploaded by an admin (Settings → Branding) when
 * present, otherwise the bundled HeavenlyMatch logo for the chosen layout.
 */
export default function BrandMark({
  variant = 'horizontal',
  logoClass = 'h-9',
  name = 'HeavenlyMatch',
}: {
  variant?: keyof typeof DEFAULTS
  logoClass?: string
  name?: string
}) {
  const custom = usePage<PageProps>().props.branding?.logo_url
  return (
    <img
      src={custom || DEFAULTS[variant]}
      alt={name}
      className={cn('w-auto max-w-[200px] shrink-0 object-contain', logoClass)}
    />
  )
}
