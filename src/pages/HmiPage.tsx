import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DetailPage } from '../components/DetailPage'
import { HmiArchitectureExplorer } from '../components/HmiArchitectureExplorer'
import { HmiScreenshotGallery } from '../components/HmiScreenshotGallery'
import { HmiEngineeringNotes } from '../components/HmiEngineeringNotes'
import { getCapability } from '../data/capabilities'

const capability = getCapability('hmi')

export default function HmiPage() {
  const [params] = useSearchParams()
  const chainId = params.get('chain')
  const [chainRequest, setChainRequest] = useState(() =>
    chainId ? { chainId, requestId: 0 } : undefined,
  )

  return (
    <DetailPage
      capability={capability}
      heroVisual={<HmiArchitectureExplorer chainRequest={chainRequest} />}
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
