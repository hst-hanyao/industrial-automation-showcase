import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import assets from 'virtual:showcase-media'
import { getMediaUrl, siteAsset } from '../../lib/media'
import { useMotionMode } from '../../features/motion/useMotionMode'

const poster = assets.find(file => file.endsWith('/wafer.webp'))
const fallback = getMediaUrl('wafer-electroplating-concept.webp')

export function HeroMedia() {
  const ref = useRef<HTMLDivElement>(null)
  const mode = useMotionMode()
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(true)
  const [posterPending, setPosterPending] = useState(true)
  const [buffering, setBuffering] = useState(false)
  const [posterError, setPosterError] = useState(false)
  const running = mode === 'full' && !paused && visible
  useEffect(() => {
    const root = ref.current
    if (!root) return
    let inView = true
    const update = () => setVisible(inView && !document.hidden)
    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      inView = entries.some(entry => entry.isIntersecting)
      update()
    }) : undefined
    observer?.observe(root)
    document.addEventListener('visibilitychange', update)
    update()
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  useEffect(() => {
    if (!posterPending || !running) return
    const timer = window.setTimeout(() => setBuffering(true), 300)
    return () => window.clearTimeout(timer)
  }, [posterPending, running])

  const richPoster = poster && !posterError
  return (
    <div ref={ref} className={'hero-art' + (richPoster ? '' : ' hero-art--fallback')} data-playing={running}
      data-buffering={(running && buffering && posterPending) || undefined}>
      <div className="hero-art__scene">
        <img alt="晶圆搬运与电镀设备概念画面" fetchPriority="high" onLoad={() => setPosterPending(false)}
          onError={() => { if (richPoster) setPosterError(true); else setPosterPending(false) }}
          src={richPoster ? siteAsset(poster) : fallback} />
        <div className="spectral-light" />
        <div className="photon-field" aria-hidden="true">
          {Array.from({ length: 34 }, (_, i) => <i key={i} style={{
            left: (i * 47 % 99) + '%', top: (i * 61 % 94) + '%',
            animationDelay: -(i * .61) + 's', animationDuration: (4 + i % 5) + 's',
          }} />)}
        </div>
      </div>
      <div className="hero-credit">
        <span>AI 生成 · 概念示意</span>
        {mode === 'full' && <button type="button" aria-label={paused ? '播放首屏动效' : '暂停首屏动效'}
          onClick={() => setPaused(!paused)}>{paused ? <Play size={15} /> : <Pause size={15} />}</button>}
      </div>
    </div>
  )
}
