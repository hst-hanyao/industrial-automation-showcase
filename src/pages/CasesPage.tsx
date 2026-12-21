import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { EngineeringCases } from '../components/EngineeringCases'
import { IntentLink } from '../components/IntentLink'
import { fieldPrinciples } from '../data/field-principles'
import { MOTION } from '../features/motion/motion-tokens'
import { useMotionMode } from '../features/motion/useMotionMode'
import { useScrollChoreography } from '../features/motion/useScrollChoreography'
import { usePageMeta } from '../hooks/usePageMeta'
import { gsap, useGSAP } from '../lib/gsap'
import '../styles/engineering-cases.css'
import '../styles/cases-page.css'

export default function CasesPage() {
  const rootRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const motionMode = useMotionMode()

  usePageMeta('现场工程与问题排查', headingRef, motionMode === 'reduced' ? 0 : MOTION.focusDelay)
  useScrollChoreography(rootRef)
  const [params] = useSearchParams()
  useEffect(() => {
    const section = params.get('section')
    if (!section || !fieldPrinciples.some(item => section === 'principle-' + item.index)) return
    const timer = window.setTimeout(() => {
      const target = document.getElementById(section)
      target?.scrollIntoView({ block: 'center', behavior: 'instant' })
      target?.focus({ preventScroll: true })
    }, motionMode === 'reduced' ? 0 : MOTION.focusDelay)
    return () => clearTimeout(timer)
  }, [params, motionMode])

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

  return (
    <main ref={rootRef} id="main-content" className="detail-page cases-page" tabIndex={-1}>
      <section className="detail-hero detail-hero--architecture cases-hero">
        <div className="detail-hero__index" aria-hidden="true">
          <span>04</span>
          <i />
          <small>现场</small>
        </div>

        <div className="detail-hero__copy">
          <p className="eyebrow" data-detail-intro>现场工程 · 疑难问题排查</p>
          <h1 ref={headingRef} tabIndex={-1} data-detail-intro>
            现场工程与问题排查
          </h1>
          <p className="detail-hero__lead" data-detail-intro>
            从伺服干扰和 RS-485 串址两次现场排查，了解如何对照波形与接线。另用 TwinCAT 设计示例讲解请求握手和数据一致性。
          </p>
          <div className="tag-row" data-detail-intro>
            <span>电磁兼容 / 伺服干扰</span>
            <span>分路供电</span>
            <span>TwinCAT 跨任务</span>
            <span>版本序列号握手</span>
            <span>RS-485 配址</span>
            <span>现场复测</span>
          </div>
        </div>

        <div className="detail-hero__visual cases-visual" data-detail-intro>
          <EngineeringCases embedded />
        </div>

        <div className="evidence-legend" data-detail-intro>
          <div>
            <span>01</span>
            <b>现场现象与设计示例</b>
            <small>复现条件与异常记录</small>
          </div>
          <div>
            <span>02</span>
            <b>排查验证与逻辑推演</b>
            <small>示波器测波与时序比对</small>
          </div>
          <div>
            <span>03</span>
            <b>改进措施与核查</b>
            <small>单机隔离与请求应答</small>
          </div>
        </div>
      </section>

      <section className="cases-methods" aria-labelledby="cases-methods-title">
        <div className="cases-methods__header" data-motion-reveal>
          <p className="eyebrow">工程实践 · 现场排查</p>
          <h2 id="cases-methods-title">现场排查清单</h2>
          <p>
            从供电、屏蔽、任务时序和总线连接四个方面核对现场条件。
            复测时保留设备型号、采样条件和观察记录。
          </p>
        </div>

        <div className="cases-methods__grid" data-motion-group>
          {fieldPrinciples.map((item) => (
            <article key={item.index} id={'principle-' + item.index} tabIndex={-1} className="cases-method-card" data-motion-item data-spotlight>
              <div className="cases-method-card__top">
                <span className="cases-method-card__badge">{item.badge}</span>
                <span className="cases-method-card__index" data-motion-counter>{item.index}</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.summary}</p>
              <ul className="cases-method-card__points">
                {item.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <nav className="project-pagination" aria-label="相邻能力项目">
        <IntentLink to="/vision">
          <span>上一页 · 03</span>
          <strong>OpenCV & HALCON 工业视觉工作台</strong>
        </IntentLink>
        <IntentLink to="/capabilities" className="project-pagination__home">
          <span>能力全景</span>
          <strong>返回能力图谱</strong>
        </IntentLink>
        <IntentLink to="/hmi">
          <span>下一页 · 01</span>
          <strong>上位机与运动控制</strong>
        </IntentLink>
      </nav>
    </main>
  )
}
