import { useEffect, useRef } from 'react'
import { useMotionMode } from '../features/motion/useMotionMode'
import '../styles/ambient.css'

const clickable = 'button, a[href], [role="button"], [role="tab"], [role="option"], summary, input[type="submit"]'

export function AmbientLight() {
  const mode = useMotionMode()
  const pulse = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const surface = pulse.current
    if (!surface || mode === 'reduced') return
    let animation: Animation | undefined
    const illuminate = (event: MouseEvent) => {
      if (event.button !== 0 || !(event.target instanceof Element)) return
      const control = event.target.closest(clickable)
      if (!control || control.matches(':disabled,[aria-disabled="true"]')) return
      const rect = event.type === 'pointerdown' ? null : control.getBoundingClientRect()
      const x = rect ? rect.left + rect.width / 2 : event.clientX
      const y = rect ? rect.top + rect.height / 2 : event.clientY
      animation?.cancel()
      surface.style.left = x + 'px'
      surface.style.top = y + 'px'
      animation = surface.animate(
        [
          { scale: '0.08', opacity: 0.85 },
          { scale: '0.54', opacity: 0.74, offset: 0.5 },
          { scale: '1', opacity: 0 },
        ],
        { duration: 480, easing: 'cubic-bezier(0.25, 0.4, 0.55, 1)' },
      )
    }
    function click(event: MouseEvent) {
      // Keyboard and assistive technology clicks have no preceding pointerdown.
      if (event.detail === 0) illuminate(event)
    }
    document.addEventListener('pointerdown', illuminate, true)
    document.addEventListener('click', click, true)
    return () => {
      document.removeEventListener('pointerdown', illuminate, true)
      document.removeEventListener('click', click, true)
      animation?.cancel()
    }
  }, [mode])
  return <>
    <div className="ambient" aria-hidden="true"><div /></div>
    <div className="ambient-pulse" ref={pulse} aria-hidden="true" />
    <div className="ambient-progress" aria-hidden="true" />
  </>
}
