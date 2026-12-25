import { lazy, Suspense, useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { CapabilityLink } from '../components/CapabilityLink'
import { IntentLink } from '../components/IntentLink'
import { getCapabilityNeighbors } from '../data/capabilities'
import { plcSourceManifest } from '../data/plc-source-loader'
import { MOTION } from '../features/motion/motion-tokens'
import { useMotionMode } from '../features/motion/useMotionMode'
import { usePageMeta } from '../hooks/usePageMeta'
import { gsap, useGSAP } from '../lib/gsap'
import { getPublishedNoteCount } from '../lib/notes/catalog'
import { mountArchitecture } from '../plc/architecture-runtime'
import architectureMarkup from '../plc/architecture.html?raw'
import '../plc/architecture.css'
import '../styles/hmi.css'
import '../styles/plc-page.css'

const PlcPackmlPanel = lazy(() => import('./PlcPackmlPanel'))
const PlcControlWorkbench = lazy(() => import('../components/plc/PlcControlWorkbench'))
const taskCount = plcSourceManifest.files.filter(file => file.ext === '.TcTTO').length
const views = [
  { id: 'architecture', label: '架构总览' },
  { id: 'walkthrough', label: '单次扫描' },
  { id: 'exchanges', label: '单元与模块交互' },
  { id: 'operations', label: '操作流程' },
  { id: 'framework', label: '框架细化' },
  { id: 'packml', label: 'PackML 参考' },
] as const
const chapterTargets = [
  { id: 'plc-architecture-top', label: '程序架构与流程' },
  { id: 'plc-control-design', label: '轴与泵的控制' },
  { id: 'plc-interlock-handoff', label: '腔室命令与状态' },
  { id: 'plc-source-browser', label: `TwinCAT 源码浏览（${plcSourceManifest.snapshot.fileCount}）` },
] as const

export default function PlcPage() {
  const [search, setSearch] = useSearchParams()
  const { key } = useLocation()
  const maintenance = search.get('edit') === '1'
  const view = views.find(({ id }) => id === search.get('view'))?.id ?? 'architecture'
  const targetSection = search.get('section')
  const initialDeviceId = search.get('fb') ?? undefined
  const initialModuleId = search.get('module') ?? undefined
  const initialFileId = search.get('file') ?? undefined
  const initialSectionId = search.get('part') ?? undefined
  const rootRef = useRef<HTMLElement>(null)
  const architectureRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const runtimeRef = useRef<ReturnType<typeof mountArchitecture> | null>(null)
  const motionMode = useMotionMode()
  const neighbors = getCapabilityNeighbors('plc')
  usePageMeta('PLC 程序架构', headingRef, motionMode === 'reduced' ? 0 : MOTION.focusDelay)

  useEffect(() => {
    if (!targetSection || !chapterTargets.some((item) => item.id === targetSection)) return
    let attempts = 0
    let frame = 0
    const tryScroll = () => {
      const target = document.getElementById(targetSection)
      if (target) {
        target.scrollIntoView({ block: 'start', behavior: 'instant' })
        return
      }
      if (attempts < 20) {
        attempts += 1
        frame = requestAnimationFrame(tryScroll)
      }
    }
    frame = requestAnimationFrame(tryScroll)
    return () => cancelAnimationFrame(frame)
  }, [key, targetSection])

  useGSAP(
    () => {
      const root = rootRef.current
      if (!root) return

      const introItems = gsap.utils.toArray<HTMLElement>('[data-detail-intro]', root)
      if (motionMode === 'reduced') {
        gsap.set(introItems, { autoAlpha: 1, y: 0 })
        return
      }

      gsap.timeline({ defaults: { duration: 0.72, ease: 'power3.out' } })
        .fromTo(introItems, { autoAlpha: 0, y: 28 }, {
          autoAlpha: 1,
          y: 0,
          stagger: 0.07,
        })
    },
    { scope: rootRef, dependencies: [motionMode], revertOnUpdate: true },
  )

  useLayoutEffect(() => {
    const root = architectureRef.current!
    root.innerHTML = architectureMarkup
    const runtime = mountArchitecture(root, { maintenance })
    runtimeRef.current = runtime
    return () => {
      runtime.destroy()
      runtimeRef.current = null
      root.replaceChildren()
    }
  }, [maintenance])

  useLayoutEffect(() => {
    if (view !== 'packml') runtimeRef.current?.setView(view)
  }, [view, maintenance])

  function selectView(id: typeof view) {
    const next = new URLSearchParams()
    if (id !== 'architecture') next.set('view', id)
    if (maintenance) next.set('edit', '1')
    setSearch(next, { preventScrollReset: true })
  }

  function jumpToSection(id: string) {
    const next = new URLSearchParams(search)
    next.set('section', id)
    setSearch(next, { preventScrollReset: true })
    document.getElementById(id)?.scrollIntoView({ behavior: motionMode === 'reduced' ? 'instant' : 'smooth', block: 'start' })
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    const index = views.findIndex(({ id }) => id === view)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? views.length - 1
      : (index + (event.key === 'ArrowRight' ? 1 : -1) + views.length) % views.length
    const tab = views[next]
    if (!tab) return
    selectView(tab.id)
    event.currentTarget.querySelector<HTMLButtonElement>('#tab-' + tab.id)?.focus()
  }

  return (
    <main ref={rootRef} id="main-content" className="detail-page plc-page" tabIndex={-1}>
      <section className="detail-hero detail-hero--architecture" id="plc-architecture-top">
        <div className="detail-hero__index" data-detail-intro aria-hidden="true"><span>02</span><i /><small>03</small></div>
        <div className="detail-hero__copy">
          <p className="eyebrow" data-detail-intro>PLC · 核心控制程序</p>
          <h1 ref={headingRef} tabIndex={-1} data-detail-intro>PLC 程序架构</h1>
          <p className="detail-hero__lead" data-detail-intro>以 CH1 腔室为例，跟踪一次手动定位请求，查看 2 ms 逻辑任务如何与两个 1 ms 任务交换命令和反馈。脱敏示例含 {plcSourceManifest.files.length - taskCount} 份 ST 程序与声明、{taskCount} 份任务配置。本例通过 GVL_HMI 交互，与上位机示例的 GVL_ADS 分属两套接口。</p>
          <div className="tag-row" data-detail-intro>
            {['TwinCAT 3', 'IEC 61131-3 ST', '三轴控制', 'Modbus / TCP', 'FB_Chamber'].map((tag) => <span key={tag} translate="no">{tag}</span>)}
          </div>
          <Link to="/learn/plc" className="detail-learning-link" data-detail-intro>
            学习记录（{getPublishedNoteCount('plc')} 篇）<span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className="detail-hero__visual hmi-explorer plc-explorer" data-detail-intro>
          <nav className="chapter-nav" aria-label="PLC 栏目章节">
            {chapterTargets.map((item) => (
              <button
                key={item.id}
                type="button"
                className="plc-chapter-btn"
                onClick={() => jumpToSection(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="hmi-explorer__toolbar">
            <div><p className="hmi-explorer__eyebrow">程序架构 · 运行流程</p><h2>程序框架与运行流程</h2></div>
          </div>
          <div className="hmi-chain-tabs" role="tablist" aria-label="PLC 说明视图" onKeyDown={onTabKeyDown}>
            {views.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={'tab-' + id}
                aria-controls={id === 'packml' ? 'view-packml' : 'plc-view-panel'}
                aria-selected={id === view}
                tabIndex={id === view ? 0 : -1}
                onClick={() => selectView(id)}
              >{label}</button>
            ))}
          </div>
          <div
            ref={architectureRef}
            id="plc-view-panel"
            className="plc-architecture"
            role="tabpanel"
            aria-labelledby={'tab-' + view}
            tabIndex={0}
            hidden={view === 'packml'}
          />
          <div id="view-packml" role="tabpanel" aria-labelledby="tab-packml" hidden={view !== 'packml'}>
            {view === 'packml' && (
              <div key="packml" data-motion-panel>
                <Suspense fallback={<p className="plc-panel-loading" role="status">正在加载 PackML 图表…</p>}>
                  <PlcPackmlPanel />
                </Suspense>
              </div>
            )}
          </div>
        </div>
        <div className="evidence-legend plc-reading-links" data-detail-intro>
          <Link className="text-link" to="/plc/case">补充阅读：TwinCAT 多任务控制案例复盘 <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      <Suspense fallback={<p className="plc-panel-loading" role="status">正在加载 Control 层设计与源码工作台…</p>}>
        <PlcControlWorkbench
          key={`${initialDeviceId ?? ''}:${initialModuleId ?? ''}:${initialFileId ?? ''}:${initialSectionId ?? ''}`}
          initialDeviceId={initialDeviceId}
          initialModuleId={initialModuleId}
          initialFileId={initialFileId}
          initialSectionId={initialSectionId}
        />
      </Suspense>

      <nav className="project-pagination" aria-label="相邻能力项目">
        <CapabilityLink capability={neighbors.previous}>
          <span>上一页 · {neighbors.previous.order}</span>
          <strong>{neighbors.previous.primaryDocument?.title ?? neighbors.previous.title}</strong>
        </CapabilityLink>
        <IntentLink to="/capabilities" className="project-pagination__home">
          <span>能力全景</span>
          <strong>返回能力图谱</strong>
        </IntentLink>
        <CapabilityLink capability={neighbors.next}>
          <span>下一页 · {neighbors.next.order}</span>
          <strong>{neighbors.next.primaryDocument?.title ?? neighbors.next.title}</strong>
        </CapabilityLink>
      </nav>
    </main>
  )
}
