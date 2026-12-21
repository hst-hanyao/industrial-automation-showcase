import { useState, type CSSProperties } from 'react'
import type { EvidenceSection } from '../data/capabilities'
import { waferMetrics, waferProcessSteps } from '../data/wafer-steps'
import { getMediaUrl } from '../lib/media'
import { ImageViewer } from './ImageViewer'
import { SafeImage } from './SafeImage'

interface TechnicalDiagramProps {
  readonly type: NonNullable<EvidenceSection['diagram']>
}

const projectionNodes = ['PLC DUT', 'ADS 读取', '通信缓存', '当前快照', '界面']
const pipelineNodes = ['图像输入', '标定', '轮廓提取', '配准', '距离测量', '结果判定']

function LinearDiagram({ nodes }: { readonly nodes: readonly string[] }) {
  return (
    <div className="linear-diagram" role="img" aria-label={nodes.join(' 到 ')}
      style={{ '--diagram-node-count': nodes.length } as CSSProperties}>
      {nodes.map((node, index) => (
        <div key={node} className="linear-diagram__item">
          <span>{String(index + 1).padStart(2, '0')}</span>
          <strong>{node}</strong>
          {index < nodes.length - 1 ? <i aria-hidden="true" /> : null}
        </div>
      ))}
    </div>
  )
}

function TasksDiagram() {
  return (
    <div className="task-diagram" role="img" aria-label="TwinCAT 三任务架构示意">
      <article><span>02 ms</span><strong>快速控制</strong><small>输入 → 逻辑 → 输出</small></article>
      <article><span>10 ms</span><strong>辅助服务</strong><small>模式 / 报警 / 配方</small></article>
      <article><span>200 ms</span><strong>界面显示</strong><small>画面刷新</small></article>
      <div className="task-diagram__bus"><i /><i /><i /></div>
    </div>
  )
}

function StateDiagram() {
  return (
    <div className="state-diagram" role="img" aria-label="整机请求、设备模式与工艺步骤三层状态机">
      <div><span>层级 01</span><strong>整机请求</strong><small>启动 / 暂停 / 停止</small></div>
      <i aria-hidden="true" />
      <div><span>层级 02</span><strong>设备模式</strong><small>回零 / 手动 / 自动</small></div>
      <i aria-hidden="true" />
      <div><span>层级 03</span><strong>工艺步骤</strong><small>完成 / 超时 / 中止</small></div>
    </div>
  )
}

function AxesDiagram() {
  return (
    <div className="axes-diagram" role="img" aria-label="轴组、插补路径和缓冲输出示意">
      <div className="axes-diagram__head"><span>联动轴组</span><b>X / Y / Z</b></div>
      <div className="axes-diagram__rails" aria-hidden="true">
        <i><b /></i><i><b /></i><i><b /></i>
      </div>
      <div className="axes-diagram__queue"><span>轨迹段 01</span><span>输出接通</span><span>轨迹段 02</span><span>输出断开</span></div>
    </div>
  )
}

function StopsDiagram() {
  return (
    <div className="stops-diagram" role="img" aria-label="受控停止和快速停止的控制器调用">
      <article><span>受控停止</span><strong>Single_Cancel</strong><small>取消当前运动 / 受控结束</small></article>
      <div aria-hidden="true">≠</div>
      <article><span>快速停止</span><strong>Rapidstop</strong><small>快速停止 / 核对停稳与复位条件</small></article>
    </div>
  )
}

function WaferDiagram() {
  const [stepIdx, setStepIdx] = useState(13)
  const current = waferProcessSteps[stepIdx] ?? waferProcessSteps[0]!
  const lastIdx = waferProcessSteps.length - 1
  const isWide = current.media.width > current.media.height

  return (
    <figure className="wafer-diagram" aria-label="晶圆外缘去边 OpenCvSharp 15 张讲解图">
      <div className="wafer-diagram__bar">
        <div className="wafer-diagram__nav" role="group" aria-label="逐图浏览处理结果">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
          >
            ← 上一张
          </button>
          <span className="wafer-diagram__counter">
            {current.index} / {String(lastIdx).padStart(2, '0')}
          </span>
          <button
            type="button"
            disabled={stepIdx === lastIdx}
            onClick={() => setStepIdx((i) => Math.min(lastIdx, i + 1))}
          >
            下一张 →
          </button>
          {stepIdx !== 0 ? (
            <button type="button" className="is-ghost" onClick={() => setStepIdx(0)}>
              从 00 原图看起
            </button>
          ) : null}
        </div>
        <ImageViewer media={current.media} description={current.change} />
      </div>

      <div
        className={`wafer-diagram__stage${isWide ? ' is-wide' : ''}`}
        style={{ aspectRatio: `${current.media.width} / ${current.media.height}` }}
      >
        <SafeImage
          key={current.media.file}
          src={getMediaUrl(current.media.file)}
          alt={current.media.alt}
          width={current.media.width}
          height={current.media.height}
          decoding="async"
        />
      </div>

      <div className="wafer-diagram__step-info" aria-live="polite" key={current.id}>
        <div className="wafer-diagram__step-head">
          <span className="wafer-diagram__stage-badge" data-stage={current.stage}>
            {current.stageLabel}
          </span>
          <strong>{current.index} · {current.title}</strong>
          <code translate="no">{current.operator}</code>
        </div>
        <p className="wafer-diagram__step-params">{current.params}</p>
        <p className="wafer-diagram__step-change">{current.change}</p>
      </div>

      <div className="wafer-diagram__steps" role="group" aria-label="选择讲解图">
        {waferProcessSteps.map((step, i) => (
          <button
            key={step.id}
            type="button"
            aria-pressed={i === stepIdx}
            data-stage={step.stage}
            onClick={() => setStepIdx(i)}
          >
            <span>{step.index}</span>
            <b>{step.shortLabel}</b>
          </button>
        ))}
      </div>

      <dl className="wafer-diagram__metrics" aria-label="AI 合成样本的离线计算结果">
        {waferMetrics.map((metric) => (
          <div key={metric.label}>
            <dt>{metric.label}</dt>
            <dd className={metric.value === 'PASS' ? 'is-pass' : undefined}>{metric.value}</dd>
            <small>{metric.note}</small>
          </div>
        ))}
      </dl>

      <figcaption className="wafer-diagram__foot">
        <p className="wafer-diagram__note">
          AI 合成样本 · OpenCvSharp 离线计算。按显示半径相减为 31.06 px，与记录值相差 0.01 px。现有精度无法确认舍入顺序，两者均在示例公差内。
        </p>
      </figcaption>
    </figure>
  )
}

export function TechnicalDiagram({ type }: TechnicalDiagramProps) {
  if (type === 'projection') return <LinearDiagram nodes={projectionNodes} />
  if (type === 'pipeline') return <LinearDiagram nodes={pipelineNodes} />
  if (type === 'tasks') return <TasksDiagram />
  if (type === 'state') return <StateDiagram />
  if (type === 'axes') return <AxesDiagram />
  if (type === 'stops') return <StopsDiagram />
  return <WaferDiagram />
}
