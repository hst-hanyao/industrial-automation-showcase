import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import assets from 'virtual:showcase-media'
import { getMediaUrl, siteAsset } from '../../lib/media'
import { useMotionMode } from '../../features/motion/useMotionMode'

const movies = assets.filter(file => file.includes('wafer-loop.'))
const poster = assets.find(file => file.endsWith('/wafer.webp'))
const fallback = getMediaUrl('wafer-electroplating-concept.webp')

function allowMovie() {
  const network = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  return !network?.saveData && !/2g|3g/.test(network?.effectiveType ?? '')
}

export function HeroMedia() {
  const ref = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const mode = useMotionMode()
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(true)
  const [ready, setReady] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [posterPending, setPosterPending] = useState(true)
  const [buffering, setBuffering] = useState(false)
  const [failed, setFailed] = useState(false)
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
    if (!running || ready || !movies.length || !allowMovie()) return
    const timer = window.setTimeout(() => setReady(true), 1200)
    return () => window.clearTimeout(timer)
  }, [running, ready])
  useEffect(() => {
    const player = video.current
    if (!player) return
    if (running) void player.play().catch(error => {
      if (error.name !== 'AbortError') setFailed(true)
    })
    else player.pause()
  }, [running, ready])

  useEffect(() => {
    if ((!posterPending && (!waiting || failed)) || !running) return
    const timer = window.setTimeout(() => setBuffering(true), 300)
    return () => window.clearTimeout(timer)
  }, [posterPending, waiting, failed, running])

  const richPoster = poster && !posterError
  return (
    <div ref={ref} className={'hero-art' + (richPoster ? '' : ' hero-art--fallback')} data-playing={running}
      data-buffering={(running && buffering && (posterPending || (waiting && !failed))) || undefined}>
      <div className="hero-art__scene">
        <img alt="晶圆搬运与电镀设备概念画面" fetchPriority="high" onLoad={() => { setPosterPending(false); setBuffering(false) }}
          onError={() => { setPosterError(true); setPosterPending(false) }}
          src={richPoster ? siteAsset(poster) : fallback} />
        {ready && !failed && mode === 'full' && <video ref={video} muted loop playsInline aria-hidden="true"
          onWaiting={() => setWaiting(true)} onPlaying={() => { setWaiting(false); setBuffering(false) }}
          onLoadStart={() => setWaiting(true)}
          poster={richPoster ? siteAsset(poster) : fallback} onError={() => setFailed(true)}>
          {movies.map((path, i) => <source key={path} src={siteAsset(path)}
            onError={() => { if (i === movies.length - 1) setFailed(true) }} />)}
        </video>}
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
