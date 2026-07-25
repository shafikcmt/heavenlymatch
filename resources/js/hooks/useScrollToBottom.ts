import { useEffect, useRef } from 'react'

/**
 * Scroll a container to its bottom whenever `dep` changes (e.g. message count).
 * Attach the returned ref to a sentinel <div> at the end of the scroll area.
 */
export function useScrollToBottom(dep: unknown, behavior: ScrollBehavior = 'smooth') {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.scrollIntoView({ behavior, block: 'end' })
  }, [dep, behavior])

  return ref
}
