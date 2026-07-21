import { Lock } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Chat avatar — gender-tinted circle. In Islamic mode the face is blurred with
 * a small lock badge (photos are always private in chat).
 */
export function ChatAvatar({
  gender,
  islamic,
  size = 'md',
}: {
  gender?: string
  islamic?: boolean
  size?: 'sm' | 'md' | 'lg'
}) {
  const dims = size === 'lg' ? 'h-11 w-11 text-xl' : size === 'sm' ? 'h-9 w-9 text-base' : 'h-12 w-12 text-xl'
  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center rounded-full',
        dims,
        gender === 'female' ? 'bg-rose-100' : 'bg-blue-100',
      )}
    >
      <span className={cn(islamic && 'blur-[3px]')}>{gender === 'female' ? '👩' : '👨'}</span>
      {islamic && (
        <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-white shadow-sm">
          <Lock size={9} className="text-slate-500" />
        </span>
      )}
    </div>
  )
}
