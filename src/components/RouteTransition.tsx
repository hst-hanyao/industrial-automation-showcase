import { useLayoutEffect, useRef } from 'react'
import { useMotionMode } from '../features/motion/useMotionMode'
import { VIEW_TRANSITION_ACTIVE_CLASS } from '../features/motion/useSharedTransition'

export function RouteTransition({ routeKey }: { routeKey: string }) {
  const previous = useRef(routeKey)
  const bar = useRef<HTMLDivElement>(null)
  const mode = useMotionMode()
  useLayoutEffect(() => {
    if (previous.current === routeKey) return
    previous.current = routeKey
    window.scrollTo(0, 0)
    if (document.documentElement.classList.contains(VIEW_TRANSITION_ACTIVE_CLASS)) return
    const content = document.getElementById('main-content')
    const reduced = mode === 'reduced'
    const fade = content?.animate?.(
      reduced ? [{ opacity: .55 }, { opacity: 1 }] : [{ opacity: .4, translate: '0 8px' }, { opacity: 1, translate: '0 0' }],
      { duration: reduced ? 120 : 240, easing: 'ease-out' },
    )
    const scan = reduced ? null : bar.current?.animate?.([
      { transform: 'scaleX(0)', opacity: 1 },
      { transform: 'scaleX(1)', opacity: 1, offset: .75 },
      { transform: 'scaleX(1)', opacity: 0 },
    ], { duration: 300, easing: 'ease-out' })
    return () => { scan?.cancel(); fade?.cancel() }
  }, [routeKey, mode])
  return <div className="route-transition" ref={bar} aria-hidden="true" />
}
