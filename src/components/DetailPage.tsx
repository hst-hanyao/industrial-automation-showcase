import { useRef, type ReactNode } from 'react'
import {
  evidenceLabels,
  getCapabilityNeighbors,
  type Capability,
  type EvidenceKind,
} from '../data/capabilities'
import { MOTION } from '../features/motion/motion-tokens'
import { useMotionMode } from '../features/motion/useMotionMode'
import { useScrollChoreography } from '../features/motion/useScrollChoreography'
import { usePageMeta } from '../hooks/usePageMeta'
import { gsap, useGSAP } from '../lib/gsap'
import { getPublishedNoteCount } from '../lib/notes/catalog'
import { CapabilityLink } from './CapabilityLink'
import { IntentLink } from './IntentLink'
import { MediaFrame } from './MediaFrame'
import { TechnicalDiagram } from './TechnicalDiagram'

const evidenceOrder: readonly EvidenceKind[] = ['project', 'review', 'design']

interface DetailPageProps {
  readonly capability: Capability
  readonly heroVisual?: ReactNode
  readonly heroLayout?: 'default' | 'architecture'
  readonly afterHero?: ReactNode
  readonly heroAction?: ReactNode
}

export function DetailPage({ capability, heroVisual, heroLayout = 'default', afterHero, heroAction }: DetailPageProps) {
  const rootRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const motionMode = useMotionMode()
  const neighbors = getCapabilityNeighbors(capability.id)

  usePageMeta(capability.title, headingRef, motionMode === 'reduced' ? 0 : MOTION.focusDelay)
  useScrollChoreography(rootRef, { deps: [capability.id] })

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
    {
      scope: rootRef,
      dependencies: [capability.id, motionMode],
      revertOnUpdate: true,
    },
  )

  return (
    <main
      ref={rootRef}
      id="main-content"
      className={`detail-page detail-page--${capability.id}`}
      tabIndex={-1}
      style={{
        '--accent': capability.accent,
        '--accent-soft': capability.accentSoft,
      } as React.CSSProperties}
    >
      <section className={`detail-hero${heroLayout === 'architecture' ? ' detail-hero--architecture' : ''}`}>
        <div className="detail-hero__index" data-detail-intro aria-hidden="true">
          <span>{capability.order}</span>
          <i />
          <small>03</small>
        </div>

        <div className="detail-hero__copy">
          <p className="eyebrow" data-detail-intro>{capability.shortName} · 核心能力</p>
          <h1 ref={headingRef} tabIndex={-1} data-detail-intro>{capability.title}</h1>
          <p className="detail-hero__lead" data-detail-intro>{capability.lead}</p>
          <div className="tag-row" data-detail-intro>
            {capability.tags.map((tag) => <span key={tag} translate="no">{tag}</span>)}
          </div>
          <div className="detail-hero__links" data-detail-intro>
            {heroAction}
            <IntentLink to={`/learn/${capability.id}`} className="detail-learning-link">
              学习记录（{getPublishedNoteCount(capability.id)} 篇）<span aria-hidden="true">↗</span>
            </IntentLink>
          </div>
        </div>

        <div className="detail-hero__visual" data-detail-intro>
          {heroVisual ?? (capability.heroMedia ? (
            <MediaFrame media={capability.heroMedia} eager />
          ) : (
            <TechnicalDiagram type="tasks" />
          ))}
        </div>

        <aside className="evidence-legend" data-detail-intro aria-label="内容分类">
          <p>内容分类索引</p>
          {evidenceOrder.map((kind) => (
            <span key={kind} data-kind={kind}>{evidenceLabels[kind]}</span>
          ))}
        </aside>
      </section>

      {afterHero}

      <div className="detail-sections">
        {capability.sections.map((section, index) => (
          <section
            key={section.id}
            id={section.id}
            className={`detail-block detail-block--${index % 2 === 0 ? 'left' : 'right'}${!section.diagram && !section.media?.length ? ' detail-block--text' : ''}`}
            data-motion-group
          >
            <header className="detail-block__header" data-motion-item>
              <div>
                <span className="evidence-badge" data-kind={section.kind}>
                  {evidenceLabels[section.kind]}
                </span>
                <p className="eyebrow">{section.eyebrow}</p>
                <h2>{section.title}</h2>
              </div>
              <span className="detail-block__number" data-motion-counter aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
            </header>

            <div className="detail-block__body">
              <div className="detail-block__copy">
                <p className="detail-block__summary" data-motion-item>{section.summary}</p>
                <ul data-motion-item>
                  {section.points.map((point) => <li key={point}>{point}</li>)}
                </ul>
                {section.code ? (
                  <pre className="code-panel" data-motion-item tabIndex={0}><code translate="no">{section.code.join('\n')}</code></pre>
                ) : null}
              </div>

              {section.diagram || section.media?.length ? <div className="detail-block__evidence" data-motion-item>
                <div style={{ display: 'grid', gap: 'inherit', minWidth: 0 }} data-motion-parallax="14">
                  {section.diagram ? <TechnicalDiagram type={section.diagram} /> : null}
                  {section.media?.map((media) => <MediaFrame key={media.file} media={media} />)}
                </div>
              </div> : null}
            </div>
          </section>
        ))}
      </div>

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
