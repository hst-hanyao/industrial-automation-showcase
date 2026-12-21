import { CaseSignal } from './CaseSignal'
import type { KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { engineeringCases, type TroubleshootingCase } from '../data/engineering-cases'

interface EngineeringCasesProps {
  readonly embedded?: boolean
}

export function EngineeringCases({ embedded = false }: EngineeringCasesProps) {
  const [params, setParams] = useSearchParams()
  const activeId = params.get('case')
  function setActiveId(id: string) {
    const next = new URLSearchParams(params)
    next.delete('section')
    next.set('case', id)
    setParams(next, { replace: true, preventScrollReset: true })
  }

  const currentCase: TroubleshootingCase | undefined =
    engineeringCases.find((item) => item.id === activeId) ?? engineeringCases[0]

  if (!currentCase) return null

  function onTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    const index = Math.max(0, engineeringCases.findIndex((item) => item.id === activeId))
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? engineeringCases.length - 1
      : (index + (event.key === 'ArrowRight' ? 1 : -1) + engineeringCases.length) % engineeringCases.length
    const next = engineeringCases[nextIndex]
    if (!next) return
    setActiveId(next.id)
    document.getElementById('eng-case-tab-' + next.id)?.focus()
  }

  return (
    <section
      id="engineering-cases"
      className={`eng-cases${embedded ? ' is-embedded' : ''}`}
      aria-labelledby={embedded ? undefined : 'eng-cases-title'}
      aria-label={embedded ? '排查案例' : undefined}
    >
      {!embedded && (
        <div className="eng-cases__header">
          <p className="eyebrow">现场工程 · 疑难问题排查</p>
          <h2 id="eng-cases-title">现场排查与通信设计</h2>
          <p>
            对照两项现场排查和一项通信设计示例。
            分别查看现象、判断依据和验证方法。
          </p>
        </div>
      )}

      <div
        className="eng-cases__tabs"
        role="tablist"
        aria-label="排查案例选择"
        onKeyDown={onTabKeyDown}
      >
        {engineeringCases.map((item) => {
          const isActive = item.id === currentCase.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={'eng-case-tab-' + item.id}
              aria-controls="eng-case-panel"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              className={`eng-cases__tab${isActive ? ' is-active' : ''}`}
              onClick={() => setActiveId(item.id)}
            >
              <span>{item.index}</span>
              <b>{item.shortTitle}</b>
            </button>
          )
        })}
      </div>

      <article
        className="case-card"
        id="eng-case-panel"
        role="tabpanel"
        aria-labelledby={'eng-case-tab-' + currentCase.id}
        tabIndex={0}
        key={currentCase.id}
        data-motion-panel
      >
        <header className="case-card__hero">
          <div className="case-card__meta">
            <span className="case-card__badge">{currentCase.badge}</span>
            <span className="case-card__category">{currentCase.category}</span>
          </div>
          <h2 id="eng-case-title" className="case-card__title">{currentCase.title}</h2>
          <p className="case-card__summary">{currentCase.summary}</p>
        </header>

        <CaseSignal id={currentCase.id} />
        <div className="case-card__grid">
          {/* 1. 现象 */}
          <div className="case-block" data-motion-item data-spotlight>
            <div className="case-block__heading">
              <span className="case-block__icon case-block__icon--symptom">01</span>
              <h4>问题现象</h4>
            </div>
            <p className="case-block__lead">{currentCase.symptom.overview}</p>
            <ul className="case-block__list">
              {currentCase.symptom.details.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>

          {/* 2. 排查 */}
          <div className="case-block" data-motion-item data-spotlight>
            <div className="case-block__heading">
              <span className="case-block__icon case-block__icon--investigation">02</span>
              <h4>排查与验证步骤</h4>
            </div>
            <p className="case-block__lead">{currentCase.investigation.overview}</p>
            <ul className="case-block__list">
              {currentCase.investigation.steps.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>

          {/* 3. 根因 */}
          <div className="case-block" data-motion-item data-spotlight>
            <div className="case-block__heading">
              <span className="case-block__icon case-block__icon--root">03</span>
              <h4>可能原因与判断依据</h4>
            </div>
            <p className="case-block__lead">{currentCase.rootCause.overview}</p>
            <ul className="case-block__list">
              {currentCase.rootCause.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>

          {/* 4. 成效概要 */}
          <div className="case-block" data-motion-item data-spotlight>
            <div className="case-block__heading">
              <span className="case-block__icon case-block__icon--solution">04</span>
              <h4>{currentCase.outcome.heading}</h4>
            </div>
            <p className="case-block__lead">{currentCase.outcome.metric}</p>
            <p className="case-card__outcome-desc">{currentCase.outcome.desc}</p>
          </div>

          {/* 5. 详细工程整改方案 (Full Width) */}
          <div className="case-block case-block--full" data-motion-item data-spotlight>
            <div className="case-block__heading">
              <span className="case-block__icon case-block__icon--solution">★</span>
              <h4>处理措施</h4>
            </div>
            <p className="case-block__lead">{currentCase.solution.overview}</p>
            <div className="case-measures">
              {currentCase.solution.measures.map((measure) => (
                <div key={measure.title} className="case-measure" data-motion-item data-spotlight>
                  <b>{measure.title}</b>
                  <p>{measure.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <footer className="case-card__footer">
          <div className="case-card__metric">
            <span className="case-card__metric-label">{currentCase.outcome.heading}</span>
            <span className="case-card__metric-value">{currentCase.outcome.metric}</span>
          </div>
          <span className="case-card__outcome-desc">{currentCase.outcome.desc}</span>
        </footer>
      </article>
    </section>
  )
}
