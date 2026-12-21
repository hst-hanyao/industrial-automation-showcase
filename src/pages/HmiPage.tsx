import { useEffect, useState } from 'react'
import { useSearchParams, useLocation } from 'react-router-dom'
import { IntentLink } from '../components/IntentLink'
import { DetailPage } from '../components/DetailPage'
import { HmiArchitectureExplorer } from '../components/HmiArchitectureExplorer'
import { HmiScreenshotGallery } from '../components/HmiScreenshotGallery'
import { HmiEngineeringNotes } from '../components/HmiEngineeringNotes'
import { getCapability } from '../data/capabilities'

const hmi = getCapability('hmi')
const motionSections = getCapability('motion').sections.map(item => ({ ...item, id: 'motion-' + item.id }))
const capability = {
  ...hmi,
  title: '上位机与运动控制',
  lead: '从 WPF 界面追踪 ADS 写入与回读，再看多轴插补、停止和诊断。ProcessEquipmentHmi 使用 GVL_ADS，PLC 页的 PlcDemo 使用 GVL_HMI。两套示例的点位未做对应。',
  sections: [...hmi.sections, ...motionSections],
}
const chapters = [
  { id: 'hmi-interface-gallery', eyebrow: '设备画面' },
  { id: 'hmi-engineering-title', eyebrow: '设计依据' },
  ...motionSections,
]

export default function HmiPage() {
  const [params] = useSearchParams()
  const { key } = useLocation()
  const section = params.get('section')
  useEffect(() => {
    if (!section || !chapters.some(item => item.id === section)) return
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(section)
      if (!target) return
      target.tabIndex = -1
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start', behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [key, section])
  return <HmiContent key={params.get('chain')} chainId={params.get('chain')} />
}

function HmiContent({ chainId }: { chainId: string | null }) {
  const [chainRequest, setChainRequest] = useState(() =>
    chainId ? { chainId, requestId: 0 } : undefined,
  )

  return (
    <DetailPage
      capability={capability}
      heroVisual={<>
        <nav className="chapter-nav" aria-label="上位机与运动控制章节">
          {chapters.map(item => <IntentLink key={item.id} to={'/hmi?section=' + item.id}>{item.eyebrow}</IntentLink>)}
          <IntentLink to="/learn/motion">运动控制笔记 ↗</IntentLink>
        </nav>
        <HmiArchitectureExplorer chainRequest={chainRequest} />
      </>}
      heroLayout="architecture"
      afterHero={(
        <>
          <HmiScreenshotGallery />
          <HmiEngineeringNotes onTraceChain={(chainId) => setChainRequest((previous) => ({ chainId, requestId: (previous?.requestId ?? 0) + 1 }))} />
        </>
      )}
    />
  )
}
