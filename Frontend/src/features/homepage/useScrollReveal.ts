import { useEffect, useRef } from 'react'

/**
 * Attaches IntersectionObserver to a container element and adds
 * 'hp-reveal--visible' to each child matching `itemSelector`,
 * with an optional stagger delay.
 */
export function useScrollReveal(
  itemSelector: string,
  staggerMs = 80,
  threshold = 0.15,
) {
  const containerRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const items = Array.from(container.querySelectorAll<HTMLElement>(itemSelector))

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          items.forEach((el, i) => {
            const delay = i * staggerMs
            setTimeout(() => el.classList.add('hp-reveal--visible'), delay)
          })
          observer.disconnect()
        })
      },
      { threshold },
    )

    observer.observe(container)
    return () => observer.disconnect()
  }, [itemSelector, staggerMs, threshold])

  return containerRef
}

/** Observe individual element with a single reveal */
export function useSingleReveal(threshold = 0.2) {
  const ref = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('hp-reveal--visible')
          observer.disconnect()
        }
      },
      { threshold },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [threshold])

  return ref
}
