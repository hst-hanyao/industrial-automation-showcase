import { useState } from 'react'
import assets from 'virtual:showcase-media'
import { siteAsset } from '../../lib/media'
import { IntentLink } from '../IntentLink'

export function OperationTrace() {
  const cabinet = assets.find(path => path.endsWith('/cabinet.webp'))
  const [showCabinet, setShowCabinet] = useState(false)
  return <div className="station">
    <div className="station-copy">
      <span className="station-type">PLC LOGIC</span>
      <h3>按下开阀，为什么还没动作？</h3>
      <p>请求送达后，PLC 还要判断许可。输出和到位反馈需要分别核对。</p>
      <div className="station-links">
        <IntentLink to="/plc?view=operations">查看操作流程</IntentLink>
        {cabinet && <button onClick={() => setShowCabinet(!showCabinet)}>切换画面</button>}
      </div>
    </div>
    <div className="station-media"><figure>
      <img alt="控制画面" src={cabinet && showCabinet ? siteAsset(cabinet) : siteAsset('media/hmi-auto-process.png')} />
      <figcaption>{showCabinet ? 'AI 生成 · 概念示意' : '软件界面截图'}</figcaption>
    </figure></div>
  </div>
}
