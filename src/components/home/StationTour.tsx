import { useState } from 'react'
import { ArrowUpRight, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import assets from 'virtual:showcase-media'
import { stations, type Station, type StationView } from '../../data/quick-tour'
import { demos, primaryPages } from '../../data/navigation'
import { getMediaUrl, siteAsset } from '../../lib/media'
import { useSharedTransition } from '../../features/motion/useSharedTransition'
import { GesturePhoto } from '../GesturePhoto'
import { IntentLink } from '../IntentLink'
import { OperationTrace } from './OperationTrace'

function viewUrl(view: StationView) {
  if ('scene' in view) {
    const file = assets.find(asset => asset.endsWith('/' + view.scene + '.webp'))
    return file && siteAsset(file)
  }
  if ('drawing' in view) return siteAsset('electrical/traceability/' + view.drawing + '.png')
  return getMediaUrl(view.file)
}

function TourLink({ title, to }: { title: string; to: string }) {
  const transition = useSharedTransition()
  if (!to.startsWith('/')) return <a href={siteAsset(to)}>{title}<ArrowUpRight size={16} /></a>
  return <IntentLink to={to} onClick={e => {
    if (e.ctrlKey || e.shiftKey || e.altKey || e.metaKey || !/^\/(hmi|vision|plc)/.test(to)) return
    e.preventDefault()
    transition(to, e.currentTarget.closest('.station')?.querySelector('.station-media') ?? null)
  }}>{title}<ArrowRight size={16} /></IntentLink>
}

function Exhibit({ station }: { station: Station }) {
  const [selected, select] = useState(0)
  const views = station.views.filter(view => viewUrl(view))
  const current = views[selected]
  const gesture = current && 'gesture' in current ? current : null
  const concept = current && 'scene' in current && !('simulation' in current)
  return <div className="station">
    <div className="station-copy">
      <span className="station-type">{gesture ? 'YOLO26s · 实拍回放' : station.category}</span>
      <h3>{gesture?.title ?? station.title}</h3>
      <p>{gesture?.summary ?? station.summary}</p>
      <div className="station-links">
        {gesture ? <TourLink title="试试手势识别" to="/vision/gesture" /> : station.links.map(([title, to]) =>
          <TourLink key={to} title={title} to={to} />)}
      </div>
    </div>
    <div className="station-media">
      <div className="station-switch" role="group" aria-label="切换展示画面">
        {views.map((view, i) => <button key={view.label} type="button" aria-pressed={i === selected}
          onClick={() => select(i)}>{view.label}</button>)}
      </div>
      {current ? <figure key={current.label} className={gesture ? 'gesture-preview' : undefined}>
        {gesture ? <GesturePhoto file={gesture.file} alt={current.label} /> :
          <img src={viewUrl(current)} alt={current.label} decoding="async" />}
        <figcaption>{gesture ? '手部实拍 · 三指' : concept ? 'AI 生成 · 概念示意' : 'drawing' in current ? '脱敏图纸 · 示例标注' :
          'simulation' in current ? '三维教学演示截图' : '软件界面截图'}</figcaption>
      </figure> : <p>从三维演示入口打开工作台</p>}
    </div>
  </div>
}

interface TourProps {
  index: number
  playRequest: number
  select: (index: number) => void
}

export function StationTour({ index, select, playRequest }: TourProps) {
  const station = stations[index] ?? stations[0]
  return <section className="tour-frame" id="tour" aria-labelledby="tour-title">
    <div className="tour-heading">
      <h2 id="tour-title" tabIndex={-1}>工程速览</h2>
      <div className="tour-controls">
        <span>0{index + 1} / 05</span>
        <button aria-label="上一站" onClick={() => select((index + 4) % 5)}><ChevronLeft /></button>
        <button aria-label="下一站" onClick={() => select((index + 1) % 5)}><ChevronRight /></button>
      </div>
    </div>
    <div className="tour-tabs" role="group" aria-label="选择工程站点">
      {stations.map((item, i) => <button key={item.id} aria-pressed={i === index}
        onClick={() => select(i)}>{item.name}</button>)}
    </div>
    <div className="tour-display" key={station.id}>
      {station.id === 'plc' ? <OperationTrace key={playRequest} startPlaying={playRequest > 0} /> : <Exhibit station={station} />}
    </div>
  </section>
}

export function ExploreMore() {
  return <section className="explore-grid" aria-label="更多工程内容">
    <h2>深入工程细节</h2>
    {[...primaryPages, ...demos].map(item => <TourLink key={item.to} title={item.title} to={item.to} />)}
  </section>
}
