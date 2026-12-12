import { ArrowUpRight } from 'lucide-react'
import { IntentLink } from '../components/IntentLink'
import { getMediaUrl } from '../lib/media'
import '../styles/gesture-link.css'
import { DetailPage } from '../components/DetailPage'
import { VisionDualEngineExplorer } from '../components/VisionDualEngineExplorer'
import { getCapability } from '../data/capabilities'

const capability = getCapability('vision')

export default function VisionPage() {
  return (
    <DetailPage
      capability={capability}
      heroVisual={<VisionDualEngineExplorer />}
      heroLayout="architecture"
      afterHero={
        <IntentLink className="gesture-link" to="/vision/gesture">
          <img src={getMediaUrl('gesture-v.webp')} alt="" width="88" height="96" loading="lazy" />
          <span>
            <strong>YOLO26s 手势识别与手指计数</strong>
            <span>对照实拍和骨架，找出手势与数量的判断差异。</span>
          </span>
          <ArrowUpRight aria-hidden="true" />
        </IntentLink>
      }
    />
  )
}
