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
            围绕晶圆电镀设备与自动化产线常见问题，说明伺服干扰、TwinCAT 跨任务数据交互，以及 RS-485 单线悬空与广播配址风险；具体方案和验证范围以各案例说明为准。
          </p>
          <div className="tag-row" data-detail-intro>
            <span>电磁兼容 / 伺服干扰</span>
            <span>双电源物理隔离</span>
            <span>TwinCAT 跨任务</span>
            <span>版本序列号握手</span>
            <span>RS-485 差分压差</span>
            <span>现场排错闭环</span>
          </div>
        </div>

        <div className="detail-hero__visual cases-visual" data-detail-intro>
          <EngineeringCases embedded />
        </div>

        <div className="evidence-legend" data-detail-intro>
          <div>
            <span>01</span>
            <b>故障现场与异常现象</b>
            <small>复现条件与异常记录</small>
          </div>
          <div>
            <span>02</span>
            <b>排查验证与逻辑推演</b>
            <small>示波器测波与时序比对</small>
          </div>
          <div>
            <span>03</span>
            <b>硬件重构与代码协议闭环</b>
            <small>物理隔离与防呆设计</small>
          </div>
        </div>
      </section>

      <section className="cases-methods" aria-labelledby="cases-methods-title">
        <div className="cases-methods__header" data-motion-reveal>
          <p className="eyebrow">现场排查方法论 · 防呆体系</p>
          <h2 id="cases-methods-title">现场排查工程准则与防呆闭环体系</h2>
          <p>
            工业现场疑难问题往往跨越电气硬件、物理电磁环境与实时软件并发三大领域。
            将现场排障经验沉淀为系统性工程守则，实现源头防呆与标准化交付。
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
