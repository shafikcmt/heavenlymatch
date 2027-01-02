import { useEffect, useRef } from 'react'
import type { useInterestReminder } from '@/hooks/useInterestReminder'

/** Note under the remind button, always one line. It is dismissed when the card around it leaves the screen. */
export default function RemindNote({ rem }: { rem: ReturnType<typeof useInterestReminder> }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const dismiss = useRef(rem.dismiss)
  dismiss.current = rem.dismiss

  // One line at any width: shrink the text until it fits.
  useEffect(() => {
    const p = ref.current
    if (!p) return
    for (let size = 12.5; size >= 9; size -= 0.5) {
      p.style.fontSize = `${size}px`
      if (p.scrollWidth <= p.clientWidth) break
    }
  }, [rem.notice])

  useEffect(() => {
    const card = ref.current?.parentElement
    if (!card) return
    let seen = false
    const io = new IntersectionObserver(([e]) => {
      if (!e) return
      if (e.isIntersecting) seen = true
      else if (seen) dismiss.current()
    })
    io.observe(card)
    return () => io.disconnect()
  }, [])

  return (
    <p ref={ref} role="status" className="mt-2 overflow-hidden whitespace-nowrap rounded-lg bg-amber-50 px-2.5 py-1.5 text-center text-[12.5px] font-medium leading-snug text-amber-800">
      {rem.notice}
    </p>
  )
}
