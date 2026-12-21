import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta'
import { useScrollChoreography } from '../features/motion/useScrollChoreography'
import { ElectricalDrawings, ElectricalTraceability, DrawingPdfLink } from './ElectricalTraceability'
import '../styles/electrical.css'

const drawingChecks = [
  {
    title: '图页组织与图纸组成',
    items: ['图框、标题栏、版本与修订记录完整', '目录、符号表、器件表和端子表相互一致', '主回路、控制回路、I/O、通信与安装图分工清晰'],
  },
  {
    title: '标识、线号与交叉引用',
    items: ['器件代号、端子号和线号规则统一', '图纸间引用能够双向追踪', '同一根导线跨页保持线号，经过端子或插接件后分段编号，网络标识单独核对'],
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

function showWiring() {
  const title = document.getElementById('wiring-trace-title')
  title?.scrollIntoView({ block: 'start' })
  title?.focus({ preventScroll: true })
}

export default function ElectricalPage() {
  const [params] = useSearchParams()
  useEffect(() => {
    if (params.get('section') !== 'wiring-trace') return
    const frame = requestAnimationFrame(showWiring)
    return () => cancelAnimationFrame(frame)
  }, [params])
  const rootRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  usePageMeta('电气设计', headingRef)
  useScrollChoreography(rootRef)

  return (
    <main ref={rootRef} id="main-content" className="electrical-page" tabIndex={-1}>
      <section className="electrical-hero">
        <div className="electrical-hero__copy">
          <p className="eyebrow">设备图纸 · 接线追溯</p>
          <h1 ref={headingRef} tabIndex={-1}>电气设计</h1>
          <p className="electrical-hero__lead">用 9 张脱敏图纸节选认识柜体和回路，再沿一路传感器信号，追踪到 PLC 输入点的 3 根导线。</p>
        </div>
        <div className="electrical-hero__actions">
          <DrawingPdfLink />
          <button type="button" className="secondary-action" onClick={showWiring}>
            <span>逐线追溯</span><span aria-hidden="true">↓</span>
          </button>
        </div>
      </section>

      <ElectricalDrawings />
      <ElectricalTraceability />

      <section className="electrical-section" aria-labelledby="drawing-title" data-motion-reveal>
        <header className="electrical-section__header">
          <div>
            <p className="eyebrow">03 · 审图清单</p>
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
    </main>
  )
}
