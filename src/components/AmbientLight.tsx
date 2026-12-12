import { useEffect, useRef } from 'react'
import { useMotionMode } from '../features/motion/useMotionMode'
import '../styles/ambient.css'

const clickable = 'button, a[href], [role="button"], [role="tab"], [role="option"], summary, input[type="submit"]'

export function AmbientLight() {
  const mode = useMotionMode()
  const pulse = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const surface = pulse.current
    if (!surface) return
    const root = document.documentElement
    let hue = 0
    let animation: Animation | undefined
    const illuminate = (event: MouseEvent) => {
      if (event.button !== 0 || !(event.target instanceof Element)) return
      const control = event.target.closest(clickable)
      if (!control || control.matches(':disabled,[aria-disabled="true"]')) return
      const rect = control.getBoundingClientRect()
      const x = event.type === 'pointerdown' ? event.clientX : rect.left + rect.width / 2
      const y = event.type === 'pointerdown' ? event.clientY : rect.top + rect.height / 2
      hue += 137
      root.style.setProperty('--sky-turn', hue + 'deg')
      if (mode === 'reduced') return
      surface.style.background = 'radial-gradient(ellipse 80% 95% at ' + x + 'px ' + y +
        'px, hsl(' + (hue + 185) + ' 100% 70% / .6), hsl(' + (hue + 250) + ' 100% 55% / .32) 38%, transparent 86%)'
      surface.style.transformOrigin = x + 'px ' + y + 'px'
      animation?.cancel()
      animation = surface.animate([
        { opacity: .45, transform: 'scale(.12)' },
        { opacity: .78, transform: 'scale(1.1)', offset: .34 },
        { opacity: 0, transform: 'scale(2.6)' },
      ], { duration: 1050, easing: 'cubic-bezier(.2,.68,.3,1)' })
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
      root.style.removeProperty('--sky-turn')
    }
  }, [mode])
  return <>
    <div className="ambient" aria-hidden="true"><div /></div>
    <div className="ambient-pulse" ref={pulse} aria-hidden="true" />
    <div className="ambient-progress" aria-hidden="true" />
  </>
}
