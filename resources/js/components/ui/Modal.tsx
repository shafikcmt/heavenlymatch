import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import React from 'react'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title?: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
  footer?: React.ReactNode
  /** Hide the top-right close button. */
  hideClose?: boolean
  /** Max-width utility for the panel. Defaults to max-w-lg. */
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

const sizeMap = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
} as const

/**
 * Accessible modal built on Radix Dialog. Backdrop blurs; the panel scales in
 * with spring easing and reverses on exit (Radix keeps it mounted during the
 * closed animation). Focus trap, Esc-to-close and scroll-lock come from Radix.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  hideClose,
  size = 'lg',
  className,
}: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            'fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm',
            'data-[state=open]:animate-fade-in',
          )}
        />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <Dialog.Content
            onOpenAutoFocus={(e) => e.preventDefault()}
            className={cn(
              'relative w-full rounded-3xl bg-white shadow-2xl',
              'data-[state=open]:animate-modal-in data-[state=closed]:animate-modal-out',
              sizeMap[size],
              className,
            )}
          >
            {!hideClose && (
              <Dialog.Close
                aria-label="Close"
                className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <X size={18} />
              </Dialog.Close>
            )}

            {(title || description) && (
              <div className="px-6 pt-6 pb-2 pr-12">
                {title && (
                  <Dialog.Title className="text-lg font-bold text-slate-900">{title}</Dialog.Title>
                )}
                {description && (
                  <Dialog.Description className="mt-1 text-sm text-slate-500">
                    {description}
                  </Dialog.Description>
                )}
              </div>
            )}

            {children && <div className="px-6 py-4">{children}</div>}

            {footer && (
              <div className="flex justify-end gap-2 px-6 pb-6 pt-2">{footer}</div>
            )}
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
