import { cn } from '@/lib/utils'
import { useScrollReveal, type RevealVariant, type ScrollRevealOptions } from '@/hooks/useScrollReveal'
import React from 'react'

export interface RevealProps extends React.HTMLAttributes<HTMLElement>, ScrollRevealOptions {
  /** Reveal direction/style. Default 'fade-up'. */
  variant?: RevealVariant
  /** Stagger delay in ms (e.g. index * 80 for a list). */
  delay?: number
  /** Element/component to render. Default 'div'. */
  as?: React.ElementType
  children: React.ReactNode
}

/**
 * Reveals its children as they scroll into view. For staggered lists, map items
 * and pass `delay={i * 80}`:
 *
 *   {items.map((it, i) => <Reveal key={it.id} delay={i * 80}>…</Reveal>)}
 */
export function Reveal({
  variant = 'fade-up',
  delay,
  as,
  once,
  threshold,
  rootMargin,
  className,
  style,
  children,
  ...props
}: RevealProps) {
  const { ref, isVisible } = useScrollReveal<HTMLElement>({ once, threshold, rootMargin })
  const Tag = (as ?? 'div') as React.ElementType

  return (
    <Tag
      ref={ref}
      className={cn('reveal', `reveal-${variant}`, isVisible && 'is-visible', className)}
      style={delay ? { ...style, transitionDelay: `${delay}ms` } : style}
      {...props}
    >
      {children}
    </Tag>
  )
}
