import { useRef, useState } from 'react'
import { ArrowLeft, RotateCcw, ScanLine } from 'lucide-react'
import { IntentLink } from '../components/IntentLink'
import { defaultGate, examples, fingerCounts, gestureNames, passesGate, predictions, summarize } from '../data/gesture'
import { usePageMeta } from '../hooks/usePageMeta'
import { getMediaUrl } from '../lib/media'
import '../styles/gesture.css'

const views = ['实拍', '叠加', '骨架'] as const
const chains = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [0, 9, 10, 11, 12], [0, 13, 14, 15, 16], [0, 17, 18, 19, 20], [5, 9, 13, 17]]

function HandView({ example }: { example: typeof examples[number] }) {
  const [view, setView] = useState<typeof views[number]>('叠加')
  const [unavailable, setUnavailable] = useState(false)
  const { prediction: [actual], points } = example
  const hasPhoto = actual === 2 && !unavailable
  const [tipX, tipY] = points[16]! // Ring fingertip in the V example
  const overlay = hasPhoto && view === '叠加'
  return <section className="hand-scope" aria-label="样本画面">
    <div className="hand-tools">
      <span><ScanLine size={17} />{hasPhoto && view === '实拍' ? '手部实拍' : '21 个关键点'}</span>
      {hasPhoto && <div role="group" aria-label="切换画面">
        {views.map(name => <button key={name} type="button" aria-pressed={view === name}
          onClick={() => setView(name)}>{name}</button>)}
      </div>}
    </div>
    <div className="hand-screen" key={actual}>
      {hasPhoto && view !== '骨架' && <img src={getMediaUrl('gesture-v.webp')} alt="伸出两根手指的 V 手势实拍"
        width="704" height="768" className={overlay ? 'hand-dim' : undefined} onError={() => setUnavailable(true)} />}
      {(!hasPhoto || view !== '实拍') && <svg viewBox="0 0 352 384" role="img"
        aria-label={gestureNames[actual] + '样本的 21 个预测关键点，橙色为指尖'}>
        <g fill="none" stroke="#5df6ff" strokeWidth="3" strokeLinejoin="round">
          {chains.map(chain => <polyline key={chain[1]} points={chain.map(i => points[i]!.join(',')).join(' ')} />)}
        </g>
        {points.map(([x, y], i) => {
          const tip = i > 0 && i % 4 === 0
          return <circle key={i} cx={x} cy={y} r={tip ? 6 : 4} fill={tip ? '#ffb34f' : '#fff'} stroke="#11245c" strokeWidth="1.5" />
        })}
        {overlay && <g transform={`translate(${tipX} ${tipY})`}>
          <circle r="12" fill="none" stroke="#ffc573" strokeWidth="1.5" />
          <path d="M-12 0h-16l-14-14h-94" fill="none" stroke="#ffc573" strokeWidth="1.6" />
          <text x="-46" y="-22" fill="#ffe1a3" fontSize="16" textAnchor="end">偏离的指尖</text>
        </g>}
      </svg>}
    </div>
    <div className="hand-caption">
      <span>实拍标注 <b>{gestureNames[actual]} · {fingerCounts[actual]} 根</b></span>
      {(!hasPhoto || view !== '实拍') && <span className="hand-tip">指尖</span>}
    </div>
  </section>
}

function GateControl({ title, value, onChange, unit }: {
  title: string; value: number; onChange: (value: number) => void; unit: string
}) {
  return <label className="hand-control">
    <span>{title}<b>{value}{unit}</b></span>
    <input type="range" min={0} max={100} value={value} aria-label={title} aria-valuetext={value + unit}
      onChange={event => onChange(event.target.valueAsNumber)} />
  </label>
}

function explain(label: number, accepted: boolean) {
  switch (label) {
    case 2:
      return accepted
        ? '只伸了两根手指，骨架却多画了一根伸直的无名指。把最低置信度调到 60%，试着拦下这次误判。'
        : '这次误判已被拦下。调整门槛只会改变是否输出，无法修正偏离手部的关键点。'
    case 1:
      return '食指指向和点赞都只伸出一根手指。即使数量正确，手势仍可能判错。'
    case 6:
      return accepted
        ? '这一次点赞通过了门槛。再看看下方统计，降低门槛后多放行了几次误判？'
        : '首选是点赞，但前两名很接近。试试把最低置信度调到 45%，再把最小分差降到 7 个百分点。'
    default:
      return '两项门槛都达到才输出。提高门槛时，原本正确的结果也可能被拦下。'
  }
}

export default function GesturePage() {
  const heading = useRef<HTMLHeadingElement>(null)
  usePageMeta('YOLO26s 手势识别与手指计数', heading)
  const [selected, select] = useState(2)
  const [gate, setGate] = useState(defaultGate)
  const example = examples[selected]!
  const [actual, best, confidence, margin] = example.prediction
  const accepted = passesGate(example.prediction, gate)
  const summary = summarize(gate)
  const reasons = [
    confidence < gate.confidence / 100 && '置信度不足',
    margin < gate.margin / 100 && '分差不足',
  ].filter(Boolean)
  const sameCount = fingerCounts[actual] === fingerCounts[best]
  const verdict = !accepted ? reasons.join('，') : actual === best ? '手势和数量均正确'
    : sameCount ? '手势判错，数量正确' : '手势和数量均判错'

  return <main className="gesture-page" id="main-content" tabIndex={-1}>
    <header>
      <IntentLink className="hand-back" to="/vision"><ArrowLeft size={16} />机器视觉</IntentLink>
      <h1 ref={heading} tabIndex={-1}><span translate="no">YOLO26s</span> 手势识别与手指计数</h1>
      <p>同样伸出一根手指，可能是食指指向，也可能是点赞。对照 21 个关键点，看看分类器如何判断。</p>
    </header>
    <div className="hand-tabs" role="group" aria-label="选择实拍样本">
      {examples.map(({ prediction: [label] }, i) => <button key={label} type="button" aria-pressed={selected === i}
        onClick={() => select(i)}>{gestureNames[label]}<span>{fingerCounts[label]} 根</span></button>)}
    </div>

    <div className="hand-lab">
      <HandView example={example} />
      <section className="hand-panel" aria-label="分类器判断">
        <div className="hand-top">
          <span className="eyebrow">离线样本回放</span>
          <button type="button" className="hand-reset" onClick={() => setGate(defaultGate)}><RotateCcw size={15} />恢复默认</button>
        </div>
        <div aria-live="polite" className="hand-answer">
          <h2>{accepted ? gestureNames[best] + ' · ' + fingerCounts[best] + ' 根' : '暂不判断'}</h2>
          <span data-state={!accepted ? 'hold' : actual === best ? 'correct' : 'error'}>{verdict}</span>
        </div>
        <dl className="hand-scores">
          <div><dt>首选手势</dt><dd>{gestureNames[best]}</dd></div>
          <div><dt>置信度</dt><dd>{(confidence * 100).toFixed(2)}%</dd></div>
          <div><dt>前两名分差</dt><dd>{(margin * 100).toFixed(2)} <small>个百分点</small></dd></div>
        </dl>
        <GateControl title="最低置信度" unit="%" value={gate.confidence}
          onChange={confidence => setGate({ ...gate, confidence })} />
        <GateControl title="最小分差" unit=" 个百分点" value={gate.margin}
          onChange={margin => setGate({ ...gate, margin })} />
        <p className="hand-insight">{explain(actual, accepted)}</p>
      </section>
    </div>

    <section className="hand-audit" aria-labelledby="holdout-title">
      <h2 id="holdout-title">{predictions.length} 张留出样本中，判对了多少？</h2>
      <table aria-live="polite">
        <thead><tr><th scope="col">识别项</th><th scope="col">正确</th><th scope="col">错误</th><th scope="col">暂不判断</th></tr></thead>
        <tbody>{([['手势', summary.gestures], ['手指数量', summary.fingers]] as const).map(([label, correct]) =>
          <tr key={label}><th scope="row">{label}</th><td>{correct}</td><td>{summary.accepted - correct}</td><td>{summary.withheld}</td></tr>)}</tbody>
      </table>
      <details>
        <summary>查看识别方法与样本来源</summary>
        <p>YOLO26s 提取手腕、指关节和指尖位置。分类器从 21 个点提取 85 维特征，综合 5 个神经网络的结果，再按首选类别给出手指数。握拳记为 0，张掌记为 5，食指指向和点赞都记为 1。</p>
        <p>206 张实拍按组内拍摄顺序划分，每组末尾留出一部分，共 57 张用于评估，其余 149 张用于训练手势分类器。上方选取七个样本，其中 V 手势保留了去背景的实拍。橙色点标出五个指尖，包含弯曲的手指。</p>
        <p>滑块只改变已记录的单张预测是否输出。表内按相同门槛重新统计全部留出样本，未计入桌面程序的方向校验与多帧投票。页面无需摄像头。</p>
      </details>
    </section>
  </main>
}
