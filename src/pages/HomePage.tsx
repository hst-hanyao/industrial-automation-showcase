import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, Box, CircuitBoard, MonitorCog, ScanLine, Waypoints } from 'lucide-react'
import { HeroMedia } from '../components/home/HeroMedia'
import { ExploreMore, StationTour } from '../components/home/StationTour'
import { stations } from '../data/quick-tour'
import { useMotionMode } from '../features/motion/useMotionMode'
import { usePageMeta } from '../hooks/usePageMeta'
import { siteAsset } from '../lib/media'
import '../styles/home.css'

const icons = [MonitorCog, CircuitBoard, Box, ScanLine, Waypoints]

export default function HomePage() {
  const heading = useRef<HTMLHeadingElement>(null)
  const reduced = useMotionMode() === 'reduced'
  const location = useLocation()
  const traceLink = new URLSearchParams(location.search).get('tour') === 'valve'
  const [index, setIndex] = useState(traceLink ? 1 : 0)
  const [playRequest, requestPlay] = useState(0)
  usePageMeta('工业自动化能力图谱', heading, reduced ? 0 : 860)

  useEffect(() => {
    if (!traceLink) return
    const frame = requestAnimationFrame(() => {
      setIndex(1)
      requestPlay(0)
      document.getElementById('tour')?.scrollIntoView({ behavior: 'instant' })
      document.getElementById('tour-title')?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [traceLink, location.key])

  function select(next: number) {
    setIndex(next)
    requestPlay(0)
  }

  function visit(next: number, play = false) {
    setIndex(next)
    requestPlay(previous => play && !reduced ? previous + 1 : 0)
    requestAnimationFrame(() => {
      document.getElementById('tour')?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' })
      document.getElementById('tour-title')?.focus({ preventScroll: true })
    })
  }

  return <main id="main-content" className="home-page" tabIndex={-1}>
    <section className="wafer-hero" aria-labelledby="home-title">
      <HeroMedia />
      <div className="hero-message">
        <p className="hero-kicker">SEMICONDUCTOR AUTOMATION</p>
        <h1 ref={heading} id="home-title" tabIndex={-1}>工业自动化<br /><span>系统设计与开发</span></h1>
        <p className="hero-summary">从上位机的一次点击，追到设备的每一步动作。</p>
        <div className="hero-actions">
          <button type="button" onClick={() => visit(1, true)}>推演一次开阀 <ArrowDownRight /></button>
          <a href={siteAsset('waferplt/')}><Box size={19} />晶圆电镀 3D <ArrowUpRight size={16} /></a>
        </div>
      </div>
      <nav className="station-strip" aria-label="五站工程速览">
        {stations.map((station, i) => {
          const Icon = icons[i]!
          return <button key={station.id} type="button" onClick={() => visit(i)}
            style={{ '--tone': station.color } as React.CSSProperties}>
            <Icon className="station-symbol" strokeWidth={1.6} aria-hidden="true" />
            <span><small>0{i + 1}</small>{station.name}</span>
            <ArrowDownRight size={16} aria-hidden="true" />
          </button>
        })}
      </nav>
    </section>
    <StationTour index={index} select={select} playRequest={playRequest} />
    <ExploreMore />
  </main>
}
