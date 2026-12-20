import { useEffect } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { DetailPage } from '../components/DetailPage'
import { VisionDualEngineExplorer } from '../components/VisionDualEngineExplorer'
import { getCapability } from '../data/capabilities'

const capability = getCapability('vision')

export default function VisionPage() {
  const [params] = useSearchParams()
  const { key } = useLocation()
  const engineParam = params.get('engine')
  const requestedEngine = engineParam === 'opencv' || engineParam === 'halcon' ? engineParam : undefined
  const section = params.get('section')

  useEffect(() => {
    if (!section || !capability.sections.some((item) => item.id === section)) return
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(section)
      if (!target) return
      target.tabIndex = -1
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start', behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [key, section])

  return (
    <DetailPage
      capability={capability}
      heroVisual={<VisionDualEngineExplorer key={requestedEngine ?? 'default'} requestedEngine={requestedEngine} />}
      heroLayout="architecture"
    />
  )
}
