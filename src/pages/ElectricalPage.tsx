import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { IntentLink } from '../components/IntentLink'
import { usePageMeta } from '../hooks/usePageMeta'
import { useScrollChoreography } from '../features/motion/useScrollChoreography'
import { ElectricalTraceability } from './ElectricalTraceability'
import '../styles/electrical.css'

const selectionSteps = [
  {
    index: '01',
    title: '需求与边界条件',
    summary: '先明确设备要完成什么，再讨论器件型号。',
    points: ['负载类型与工作制', '供电制式与可用容量', '环境温湿度、防护与安装条件', '控制方式、通信协议与安全要求'],
  },
  {
    index: '02',
    title: '供电、保护与控制',
    summary: '按功能层级拆解电源、保护、控制、I/O 与通信。',
    points: ['电源容量、电压范围与冗余需求', '短路、过载、漏电和浪涌保护', 'I/O 数量、类型与扩展余量', '通信接口、隔离方式与网络拓扑'],
  },
  {
    index: '03',
    title: '安装、散热与维护',
    summary: '选型结果必须能够被安装、接线、检修和替换。',
    points: ['柜内空间、线径与端子数量', '发热估算、通风与器件降额', '接线方向、屏蔽与接地', '备件策略、标识与维护窗口'],
  },
  {
    index: '04',
    title: '依据记录与复核',
    summary: '把假设、计算、厂家资料和待确认项放在同一份记录中。',
    points: ['记录额定参数与计算过程', '标注厂家资料版本与出处', '列出未确认条件和责任人', '设计评审后更新选型结论'],
  },
] as const

const drawingChecks = [
  {
    title: '图页组织与图纸组成',
    items: ['图框、标题栏、版本与修订记录完整', '目录、符号表、器件表和端子表相互一致', '主回路、控制回路、I/O、通信与安装图分工清晰'],
  },
  {
    title: '标识、线号与交叉引用',
    items: ['器件代号、端子号和线号规则统一', '图纸间引用能够双向追踪', '同一网络在不同图页的线号保持一致'],
  },
  {
    title: '回路阅读与一致性检查',
    items: ['主回路容量与保护器件匹配', '控制回路电压、触点容量与输出类型匹配', 'I/O 地址、端子分配和程序符号对应', '通信拓扑、终端匹配、隔离与屏蔽说明清楚'],
  },
  {
    title: '审查、修改与版本管理',
    items: ['修改原因、影响范围与确认人可追溯', '图纸、BOM 和程序版本保持同步', '发布前执行交叉引用与禁词检查', '归档原始版本和最终签署版本'],
  },
] as const

export default function ElectricalPage() {
  const [params] = useSearchParams()
  useEffect(() => {
    if (params.get('section') !== 'wiring-trace') return
    const frame = requestAnimationFrame(() => {
      const title = document.getElementById('wiring-trace-title')
      title?.scrollIntoView({ block: 'start' })
      title?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [params])
  const rootRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  usePageMeta('电气选型与制图', headingRef)
  useScrollChoreography(rootRef)

  return (
    <main ref={rootRef} id="main-content" className="electrical-page" tabIndex={-1}>
      <section className="electrical-hero">
        <div className="electrical-hero__copy">
          <p className="eyebrow">Electrical Engineering · Method Guide</p>
          <h1 ref={headingRef} tabIndex={-1}>电气选型与制图</h1>
          <p className="electrical-hero__lead">
            以需求为起点，把供电、保护、控制、I/O、通信、安装与维护条件串成可复查的选型依据，再用统一的图纸组织与标识规则落地。
          </p>
          <div className="electrical-hero__actions">
            <button type="button" className="primary-action" onClick={() => document.getElementById('selection-flow')?.scrollIntoView({ behavior: 'smooth' })}>
              <span>查看选型流程</span><span aria-hidden="true">↓</span>
            </button>
            <button type="button" className="secondary-action" onClick={() => {
              const heading = document.getElementById('wiring-trace-title')
              heading?.focus({ preventScroll: true })
              heading?.scrollIntoView({ block: 'start' })
            }}>
              <span>查看接线案例</span><span aria-hidden="true">↓</span>
            </button>
            <IntentLink className="secondary-action" to="/learn"><span>返回学习记录</span><span aria-hidden="true">↗</span></IntentLink>
          </div>
        </div>
        <div className="electrical-hero__index" aria-hidden="true">
          <span>E</span>
          <i />
          <small>METHOD</small>
        </div>
      </section>

      <aside className="electrical-disclaimer" role="note">
        <strong>使用边界</strong>
        <p>本页展示通用方法，不构成具体项目选型结论。器件型号、额定参数、尺寸、接线与安装要求，以厂家资料、适用规范和实际项目条件为准。</p>
      </aside>

      <section id="selection-flow" className="electrical-section" aria-labelledby="selection-title" data-motion-reveal>
        <header className="electrical-section__header">
          <div>
            <p className="eyebrow">01 · Selection</p>
            <h2 id="selection-title">电气选型流程</h2>
          </div>
          <p>先确认约束，再比较方案，最后形成可追溯记录。</p>
        </header>
        <div className="electrical-steps">
          {selectionSteps.map((step) => (
            <article key={step.index} className="electrical-step">
              <span>{step.index}</span>
              <h3>{step.title}</h3>
              <p>{step.summary}</p>
              <ul>{step.points.map((point) => <li key={point}>{point}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>

      <section className="electrical-section" aria-labelledby="drawing-title" data-motion-reveal>
        <header className="electrical-section__header">
          <div>
            <p className="eyebrow">02 · Drawing</p>
            <h2 id="drawing-title">电气制图与审查要点</h2>
          </div>
          <p>点击条目展开检查清单，按项目实际范围取舍。</p>
        </header>
        <div className="electrical-checks">
          {drawingChecks.map((group, index) => (
            <details key={group.title} open={index === 0}>
              <summary><span>{String(index + 1).padStart(2, '0')}</span>{group.title}<i aria-hidden="true">＋</i></summary>
              <ul>{group.items.map((item) => <li key={item}>{item}</li>)}</ul>
            </details>
          ))}
        </div>
      </section>

      <ElectricalTraceability />

      <section className="electrical-section electrical-section--record" aria-labelledby="record-title" data-motion-reveal>
        <header className="electrical-section__header">
          <div>
            <p className="eyebrow">03 · Review Record</p>
            <h2 id="record-title">选型记录建议字段</h2>
          </div>
        </header>
        <div className="electrical-record">
          {['需求编号与设备名称', '供电与负载条件', '候选器件与关键参数', '计算依据与厂家资料', '安装、散热与维护约束', '风险、假设与待确认项', '评审结论、版本与日期'].map((field) => (
            <div key={field}><span aria-hidden="true">□</span>{field}</div>
          ))}
        </div>
      </section>
    </main>
  )
}
