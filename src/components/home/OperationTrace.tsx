import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Binary, CircuitBoard, Code2, Monitor, Pause, Play, RotateCcw, StepForward, Waypoints } from 'lucide-react'
import assets from 'virtual:showcase-media'
import { stations } from '../../data/quick-tour'
import { trackLoading } from '../../lib/loading'
import { siteAsset } from '../../lib/media'
import { lastStep, traceFrame, traceSteps, type Scenario } from '../../lib/operation-trace'
import { IntentLink } from '../IntentLink'
import '../../styles/trace.css'

const cabinet = assets.find(path => path.endsWith('/cabinet.webp'))
const signals = [
  { name: '请求', Icon: Monitor },
  { name: '许可', Icon: CircuitBoard },
  { name: '输出', Icon: Binary },
  { name: '反馈', Icon: Waypoints },
]

function SignalPanel({ frame, index }: { frame: ReturnType<typeof traceFrame>; index: number }) {
  const active = [frame.received || index === 2, frame.permit, frame.output, frame.feedback]
  return <div className="trace-panel" data-blocked={frame.permit === false}>
    <div className="trace-meter"><span>离线推演 &nbsp; / &nbsp; 信号追踪</span><span>0{index + 1} / 08</span></div>
    <div className="trace-signals">
      {signals.map(({ name, Icon }, i) => <div key={name} data-lit={active[i]} data-stop={i === 1 && frame.permit === false}>
        <span><Icon strokeWidth={1.6} /></span>
        {name}<strong>{frame.signals[i]}</strong>
      </div>)}
    </div>
    <div className="trace-readout" aria-live="polite" aria-atomic="true">
      <strong>{frame.title}</strong>
      <p>{frame.text}</p>
    </div>
  </div>
}

type Snippets = typeof import('../../data/hmi-source-snippets.json')

function SourcePanel({ source }: { source?: string }) {
  const [snippets, setSnippets] = useState<Snippets>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    void trackLoading(import('../../data/hmi-source-snippets.json')).then(module => setSnippets(module.default)).catch(() => setFailed(true))
  }, [])
  const snippet = snippets?.find(item => item.id === (source ?? 'ads-packet'))
  return <div className="trace-panel trace-source">
    <strong>WPF · {source ? '通用数字输出与回读' : '通用写入示例，阀门逻辑见扩展设计'}</strong>
    {snippet ? <>
      <span>{snippet.file} · L{snippet.startLine}</span>
      <pre tabIndex={0} key={snippet.id}><code translate="no">{snippet.lines.map(line => line.replace(/^ {8}/, '')).join('\n')}</code></pre>
    </> : <p role="status">{failed ? '片段加载失败，请打开下方写入链查看。' : '正在载入源码…'}</p>}
  </div>
}

export function OperationTrace({ startPlaying }: { startPlaying: boolean }) {
  const [scenario, setScenario] = useState<Scenario>('normal')
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(startPlaying)
  const [view, setView] = useState('signals')
  const root = useRef<HTMLDivElement>(null)
  const frame = traceFrame(scenario, index)
  const finished = index === lastStep

  useEffect(() => {
    if (!playing || !root.current) return
    const pause = () => { if (document.hidden) setPlaying(false) }
    document.addEventListener('visibilitychange', pause)
    // The hero action scrolls the trace into view before playback begins.
    let hasEntered = false
    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) hasEntered = true
        else if (hasEntered) setPlaying(false)
      }
    }) : undefined
    observer?.observe(root.current)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', pause)
    }
  }, [playing])

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      setIndex(index + 1)
      if (index + 1 === lastStep) setPlaying(false)
    }, 1800)
    return () => window.clearTimeout(timer)
  }, [playing, index])

  function seek(step: number) {
    setPlaying(false)
    setIndex(step)
    setView('signals')
  }

  return <div className="trace" ref={root}>
    <div className="trace-title">
      <h3>{stations[1].title}</h3>
      <div className="station-switch" role="group" aria-label="选择开阀条件">
        {(['normal', 'blocked'] as const).map(key => <button key={key} type="button" aria-pressed={scenario === key}
          onClick={() => { setScenario(key); seek(key !== scenario ? Math.max(4, index) : index) }}>{key === 'normal' ? '正常执行' : '许可不足'}</button>)}
      </div>
    </div>
    <div className="trace-layout">
      <div className="trace-steps" role="group" aria-label="选择推演步骤">
        {traceSteps.map((step, i) => <button key={step.label} type="button" aria-current={index === i ? 'step' : undefined}
          data-complete={index > i} onClick={() => seek(i)}><span>0{i + 1}</span>{step.label}</button>)}
      </div>
      <div className="trace-view">
        {view === 'code' ? <SourcePanel source={frame.source} /> :
          view === 'cabinet' && cabinet ? <figure className="trace-panel trace-cabinet">
            <img src={siteAsset(cabinet)} alt="工业控制柜内部概念图" /><figcaption>AI 生成 · 概念示意</figcaption>
          </figure> : <SignalPanel frame={frame} index={index} />}
      </div>
    </div>
    <div className="trace-toolbar">
      <div className="trace-buttons">
        <button type="button" onClick={() => { if (finished) setIndex(0); setView('signals'); setPlaying(!playing) }}>
          {playing ? <Pause /> : <Play />}{playing ? '暂停' : finished ? '重新演示' : '自动演示'}
        </button>
        <button type="button" disabled={finished} onClick={() => seek(index + 1)}><StepForward />单步</button>
        <button type="button" aria-label="重新开始" onClick={() => seek(0)}><RotateCcw /></button>
      </div>
      <div className="trace-buttons">
        <button type="button" aria-pressed={view === 'code'} onClick={() => {
          setPlaying(false); setView(view === 'code' ? 'signals' : 'code')
        }}><Code2 />{view === 'code' ? '返回推演' : '查看源码'}</button>
        {cabinet && <button type="button" aria-pressed={view === 'cabinet'} onClick={() => {
          setPlaying(false); setView(view === 'cabinet' ? 'signals' : 'cabinet')
        }}>{view === 'cabinet' ? '返回推演' : '控制柜概念'}</button>}
      </div>
    </div>
    <div className="trace-foot">
      <p>离线推演 · WPF 示例使用 GVL_ADS，PlcDemo 使用 GVL_HMI。开阀是扩展示例，当前 CH1 未接入阀门命令与到位反馈。</p>
      <nav aria-label="推演参考资料">
        <IntentLink to="/hmi?chain=manual">写入链<ArrowUpRight /></IntentLink>
        <IntentLink to="/plc?view=operations">PLC 操作流程<ArrowUpRight /></IntentLink>
        <IntentLink to="/hmi?chain=status">回读链<ArrowUpRight /></IntentLink>
      </nav>
    </div>
  </div>
}
