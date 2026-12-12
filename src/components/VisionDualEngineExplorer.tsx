import { useState, type KeyboardEvent } from 'react'
import { visionEngines, type VisionEngine } from '../data/vision-dual-engine'
import { getMediaUrl } from '../lib/media'
import '../styles/vision-explorer.css'

const panelNotes = {
  opencv: [
    '先检查曝光与图像格式，保留原始帧，便于用同一张图复查算法。',
    '将参考边缘和实际轮廓叠加，逐段检查偏差是否来自定位。',
    '把标定、轮廓提取、配准和距离计算按顺序连接，再核对每一步的输出。',
    '单独运行一个算法，固定输入图像与参数，比较输出轮廓和距离。',
    '核对标定参数是否匹配当前相机和分辨率，再将像素距离换算成实际尺寸。',
  ],
  halcon: [
    '先用离线图像检查配方。相机触发与采集时序仍需连接实机验证。',
    '在样图上框选感兴趣区域，确认目标边缘位于区域内。',
    '逐步执行配方，查看分支条件与循环结束时的中间结果。',
    '从原生算子和组合方法中选择步骤，分别核对图像、区域与数值输出。',
    '检查标定板特征点与图像坐标的对应关系。离线示教图中的距离单位仍为像素。',
  ],
}

function WorkbenchPanels({ engine }: { engine: VisionEngine }) {
  const [active, select] = useState(0)
  const offline = engine.id === 'halcon'
  return <div className="vision-pipeline">
    <span className="vision-pipeline__label">选择工作台功能区</span>
    <div className="vision-pipeline__steps">
      {engine.panels.map((panel, i) => <button type="button" key={panel} aria-pressed={i === active}
        className="vision-pipeline__step" onClick={() => select(i)}>
        <span>0{i + 1}</span><b>{panel}</b>
      </button>)}
    </div>
    <div className="vision-preview">
      <img src={getMediaUrl(offline ? 'halcon-offline-roi.png' : 'vision-workbench.png')}
        alt={offline ? 'HALCON 离线示教画面' : '晶圆检测工作台总览'} />
      <div aria-live="polite"><small>{offline ? '离线示教' : '工作台总览'} · 核对方法</small>
        <h3>{engine.panels[active]}</h3><p>{panelNotes[engine.id][active]}</p></div>
    </div>
  </div>
}

export function VisionDualEngineExplorer() {
  const [activeId, setActiveId] = useState<VisionEngine['id']>('opencv')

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
