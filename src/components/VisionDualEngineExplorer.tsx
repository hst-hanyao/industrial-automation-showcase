import { useState, type KeyboardEvent } from 'react'
import { visionEngines, type VisionEngine } from '../data/vision-dual-engine'
import { getMediaUrl } from '../lib/media'
import { ImageViewer } from './ImageViewer'
import { SafeImage } from './SafeImage'
import '../styles/vision-explorer.css'

function WorkbenchPanels({ engine }: { engine: VisionEngine }) {
  const [active, select] = useState(engine.defaultPanelIndex)
  const offline = engine.id === 'halcon'
  const detail = engine.panelDetails[active] ?? engine.panelDetails[engine.defaultPanelIndex]!
  const media = engine.previewMedia
  const stepLabel = String(active + 1).padStart(2, '0')
  const totalLabel = String(engine.panels.length).padStart(2, '0')

  return (
    <div className="vision-pipeline">
      <span className="vision-pipeline__label">工作台功能区与核对要点（切换查看各环节说明）</span>
      <div className="vision-pipeline__steps">
        {engine.panels.map((panel, i) => (
          <button
            type="button"
            key={panel}
            aria-pressed={i === active}
            className="vision-pipeline__step"
            onClick={() => select(i)}
          >
            <span>0{i + 1}</span>
            <b>{panel}</b>
          </button>
        ))}
      </div>
      <div className="vision-preview">
        <figure className="vision-preview__media">
          <SafeImage
            src={getMediaUrl(media.file)}
            alt={media.alt}
            width={media.width}
            height={media.height}
            decoding="async"
          />
          <figcaption className="vision-preview__caption">
            <span className="vision-preview__hint">{detail.screenshotHint}</span>
            <ImageViewer media={media} description={detail.screenshotHint} />
          </figcaption>
        </figure>
        <div className="vision-preview__detail" aria-live="polite" key={active}>
          <div className="vision-preview__meta">
            <small>
              步骤 {stepLabel} / {totalLabel} · {offline ? 'HALCON 离线示教' : 'OpenCvSharp 工作台'}
            </small>
            <span className={`vision-preview__badge${detail.inScreenshot ? ' is-visible' : ''}`}>
              {detail.inScreenshot ? '左侧截图可见' : '共用代表截图'}
            </span>
          </div>
          <h3>{engine.panels[active]}</h3>
          <p>{detail.note}</p>
          <ul className="vision-preview__checks" aria-label="本环节核对要点">
            {detail.checkPoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

interface VisionDualEngineExplorerProps {
  readonly requestedEngine?: VisionEngine['id']
}

export function VisionDualEngineExplorer({ requestedEngine }: VisionDualEngineExplorerProps = {}) {
  const [activeId, setActiveId] = useState<VisionEngine['id']>(requestedEngine ?? 'opencv')

  const currentEngine: VisionEngine | undefined =
    visionEngines.find((item) => item.id === activeId) ?? visionEngines[0]

  if (!currentEngine) return null

  function onTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    const index = visionEngines.findIndex((item) => item.id === activeId)
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? visionEngines.length - 1
      : (index + (event.key === 'ArrowRight' ? 1 : -1) + visionEngines.length) % visionEngines.length
    const next = visionEngines[nextIndex]
    if (!next) return
    setActiveId(next.id)
    document.getElementById('vision-tab-' + next.id)?.focus()
  }

  return (
    <div className="vision-explorer" role="region" aria-label="双引擎视觉工作台架构解析">
      <div className="vision-explorer__tabs">
        <div
          className="vision-explorer__nav"
          role="tablist"
          aria-label="视觉引擎选择"
          onKeyDown={onTabKeyDown}
        >
          {visionEngines.map((engine) => {
            const isActive = engine.id === currentEngine.id
            return (
              <button
                key={engine.id}
                type="button"
                role="tab"
                id={'vision-tab-' + engine.id}
                aria-controls="vision-engine-panel"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                className={`vision-explorer__btn${isActive ? ' is-active' : ''}`}
                onClick={() => setActiveId(engine.id)}
              >
                <span>{engine.id === 'opencv' ? '01' : '02'}</span>
                <b>{engine.shortName}</b>
              </button>
            )
          })}
        </div>
        <span className="vision-explorer__meta">{currentEngine.version}</span>
      </div>

      <div
        className="vision-explorer__body"
        id="vision-engine-panel"
        role="tabpanel"
        aria-labelledby={'vision-tab-' + currentEngine.id}
        tabIndex={0}
        key={currentEngine.id}
        data-motion-panel
      >
        <div className="vision-explorer__banner" data-motion-item>
          <h2>{currentEngine.name}</h2>
          <p>{currentEngine.summary}</p>
        </div>

        <WorkbenchPanels engine={currentEngine} />
        <div className="vision-pillars">
          {currentEngine.pillars.map((pillar) => (
            <div key={pillar.title} className="vision-pillar" data-motion-item>
              <h3>{pillar.title}</h3>
              <p>{pillar.desc}</p>
              <div className="vision-pillar__tags">
                {pillar.tags.map((tag) => (
                  <span key={tag} className="vision-pillar__tag">{tag}</span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* 算子与算法分类 */}
        <div className="vision-ops">
          <span className="vision-ops__label">算子与算法目录</span>
          <div className="vision-ops__grid">
            {currentEngine.operatorCategories.map((cat) => (
              <div key={cat.category} className="vision-op-card" data-motion-item>
                <div className="vision-op-card__top">
                  <b>{cat.category}</b>
                  <span>{cat.count}</span>
                </div>
                <small>{cat.examples.join(' · ')}</small>
              </div>
            ))}
          </div>
        </div>

        {/* 验证与成效 */}
        <div className="vision-verifications">
          {currentEngine.verifications.map((veri) => (
            <div key={veri.title} className="vision-veri-item" data-motion-item>
              <span className="vision-veri-item__metric">{veri.metric}</span>
              <b>{veri.title}</b>
              <p>{veri.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
