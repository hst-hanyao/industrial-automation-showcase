import { useState } from 'react'

const examples = {
  'case-01-emc-power': {
    label: '模拟量信号', modes: ['伺服加减速', '干扰减弱'],
    paths: ['M0 63H75l8 -8 6 20 6 -58 7 84 8 -76 6 60 8 -47 9 30 8 -9 6 5H263l7 -9 6 19 6 -53 7 78 8 -73 6 62 9 -35 7 16 8 -6H420', 'M0 63H75l10 -3 10 6 10 -4 12 1H263l10 -3 10 6 10 -4 12 1H420'],
    tips: ['把跳变时刻和伺服加减速时刻对齐，先判断是否同步出现。', '在相同运动条件下复测，比较跳变幅度和误报警次数。'],
  },
  'case-02-cross-task-concurrency': {
    label: '采样与请求', modes: ['短脉冲', '保持至应答'],
    paths: ['M0 91H118V31H162V91H420', 'M0 91H118V31H260V91H420'],
    tips: ['竖线代表接收任务的采样时刻。短请求刚好落在两次采样之间，接收方读不到它。', '设计示例中请求保留到应答，接收任务可在中间的采样点读到它。'],
  },
  'case-03-rs485-differential-floating': {
    label: 'RS-485 差分信号', modes: ['单线悬空', '完全断开'],
    paths: ['M0 65L34 61 42 72 52 30 89 38 95 82 121 72 130 35 182 47 191 86 218 78 227 29 257 44 269 76 301 85 312 48 330 51 355 66 382 59 420 64', 'M0 64H420'],
    tips: ['只断开一根线时，接收端仍可能出现变化的压差，部分设备可能收到广播。', '示意总线信号不再传入该支路。接收端静态电平取决于偏置与收发器。'],
  },
}

export function CaseSignal({ id }: { id: string }) {
  const [mode, setMode] = useState(0)
  const example = examples[id as keyof typeof examples]
  if (!example) return null
  return <section className="case-signal" aria-label={example.label}>
    <div>
      <strong>{example.label} · 原理示意，非实测</strong>
      <div>{example.modes.map((label, i) => <button key={label} type="button" aria-pressed={mode === i}
        onClick={() => setMode(i)}>{label}</button>)}</div>
      <p aria-live="polite">{example.tips[mode]}</p>
    </div>
    <svg viewBox="0 0 420 130" role="img" aria-label={example.modes[mode] + '波形示意'}>
      {id === 'case-02-cross-task-concurrency' && [70,210,350].map(x =>
        <path key={x} stroke="#bcbcff" strokeDasharray="4 4" d={'M' + x + ' 0v130'} />)}
      <path key={mode} className="signal-plot" pathLength="1" d={example.paths[mode]} fill="none"
        stroke={mode ? '#49ffe3' : '#ffb26b'} strokeWidth="3" strokeLinejoin="round" />
    </svg>
  </section>
}
