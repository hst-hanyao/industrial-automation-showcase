import { useState, type CSSProperties } from 'react'
import type { EvidenceSection, MediaAsset } from '../data/capabilities'
import { getMediaUrl } from '../lib/media'
import { ImageViewer } from './ImageViewer'
import { SafeImage } from './SafeImage'

interface TechnicalDiagramProps {
  readonly type: NonNullable<EvidenceSection['diagram']>
}

const projectionNodes = ['PLC DUT', 'ADS 读取', '通信缓存', '当前快照', '界面']
const pipelineNodes = ['图像输入', '标定', '轮廓提取', '配准', '距离测量', '结果判定']

const waferEbrMedia: MediaAsset = {
  file: 'wafer-ebr-sample.webp',
  alt: 'AI 生成的 300 mm 铜电镀完成晶圆外缘去边（EBR）俯视示意样本',
  caption: 'AI 生成 · 电镀铜晶圆去边（EBR）示意样本',
  width: 1024,
  height: 1024,
}

// 实测自 public/media/wafer-ebr-sample.webp（0..1000 归一化坐标）
const WAFER_CX = 499.2
const WAFER_CY = 499.3
const WAFER_R_OUTER = 451.0
const COPPER_CX = 499.3
const COPPER_CY = 499.5
const COPPER_R = 419.0
const NOTCH_DEPTH = 14.6

function angularDistanceDeg(a: number, b: number) {
  const diff = ((a - b + 540) % 360) - 180
  return Math.abs(diff)
}

function demoCopperOffset(angleDeg: number) {
  // 在右上 1:30–2:30（-35° 附近）平滑模拟局部内缩偏差，用于演示法向测距高亮
  const dist = angularDistanceDeg(angleDeg, -35)
  if (dist > 28) return 0
  return 14 * Math.cos((dist / 28) * (Math.PI / 2)) ** 2
}

const detectedContourPath = (() => {
  const points: string[] = []
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180
    const r = COPPER_R - demoCopperOffset(a)
    const x = (COPPER_CX + Math.cos(rad) * r).toFixed(1)
    const y = (COPPER_CY + Math.sin(rad) * r).toFixed(1)
    points.push(`${a === 0 ? 'M' : 'L'}${x} ${y}`)
  }
  return `${points.join(' ')} Z`
})()

const normalVectors = Array.from({ length: 36 }, (_, idx) => {
  const a = idx * 10
  const rad = (a * Math.PI) / 180
  const offset = demoCopperOffset(a)
  const rInner = COPPER_R - offset
  return {
    key: a,
    x1: Number((COPPER_CX + Math.cos(rad) * rInner).toFixed(1)),
    y1: Number((COPPER_CY + Math.sin(rad) * rInner).toFixed(1)),
    x2: Number((WAFER_CX + Math.cos(rad) * WAFER_R_OUTER).toFixed(1)),
    y2: Number((WAFER_CY + Math.sin(rad) * WAFER_R_OUTER).toFixed(1)),
    deviation: offset > 2,
  }
})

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
    <div className="stops-diagram" role="img" aria-label="正常停止和急停的不同控制语义">
      <article><span>受控停止</span><strong>Single_Cancel</strong><small>取消当前运动 / 受控结束</small></article>
      <div aria-hidden="true">≠</div>
      <article><span>快速停止</span><strong>Rapidstop</strong><small>快速停止 / 锁定 / 复位</small></article>
    </div>
  )
}

function WaferDiagram() {
  const [showOverlay, setShowOverlay] = useState(true)

  return (
    <figure className="wafer-diagram" aria-label="晶圆参考外缘、检测铜边与法向距离测量示意">
      <div className="wafer-diagram__bar">
        <div className="wafer-diagram__modes" role="group" aria-label="切换晶圆检测视图">
          <button type="button" aria-pressed={showOverlay} onClick={() => setShowOverlay(true)}>
            检测叠加
          </button>
          <button type="button" aria-pressed={!showOverlay} onClick={() => setShowOverlay(false)}>
            模拟原图
          </button>
        </div>
        <ImageViewer
          media={waferEbrMedia}
          description="AI 生成的 300 mm 铜电镀完成晶圆去边（EBR）示意样本，无真实产线数据。"
        />
      </div>

      <div className="wafer-diagram__stage">
        <SafeImage
          src={getMediaUrl(waferEbrMedia.file)}
          alt={waferEbrMedia.alt}
          width={waferEbrMedia.width}
          height={waferEbrMedia.height}
          decoding="async"
        />
        {showOverlay ? (
          <svg
            viewBox="0 0 1000 1000"
            className="wafer-diagram__overlay"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="wafer-scan-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.95" />
              </linearGradient>
            </defs>

            {/* 参考外缘圆 */}
            <circle
              cx={WAFER_CX}
              cy={WAFER_CY}
              r={WAFER_R_OUTER}
              fill="none"
              stroke="#22d3ee"
              strokeWidth="3.2"
              strokeDasharray="14 9"
            />

            {/* 法向测距采样向量（36 条径向采样，右上局部偏差高亮琥珀色） */}
            {normalVectors.map((vec) => (
              <line
                key={vec.key}
                x1={vec.x1}
                y1={vec.y1}
                x2={vec.x2}
                y2={vec.y2}
                stroke={vec.deviation ? '#fbbf24' : '#60a5fa'}
                strokeWidth={vec.deviation ? '4.5' : '2.6'}
                strokeLinecap="round"
                opacity={vec.deviation ? '0.98' : '0.82'}
              />
            ))}

            {/* 检测铜边轮廓 */}
            <path
              d={detectedContourPath}
              fill="none"
              stroke="#34d399"
              strokeWidth="3.6"
              strokeLinejoin="round"
            />

            {/* 底部 6 点钟 Notch 定向准星 */}
            <g stroke="#22d3ee" strokeWidth="2.8" fill="none">
              <line x1={WAFER_CX} y1={WAFER_CY + WAFER_R_OUTER - 34} x2={WAFER_CX} y2={WAFER_CY + WAFER_R_OUTER + 24} />
              <line x1={WAFER_CX - 18} y1={WAFER_CY + WAFER_R_OUTER - NOTCH_DEPTH} x2={WAFER_CX + 18} y2={WAFER_CY + WAFER_R_OUTER - NOTCH_DEPTH} />
              <circle cx={WAFER_CX} cy={WAFER_CY + WAFER_R_OUTER - NOTCH_DEPTH} r="7" />
            </g>

            {/* 柔和旋转扫描线 */}
            <g className="wafer-diagram__scan">
              <line
                x1={WAFER_CX}
                y1={WAFER_CY}
                x2={WAFER_CX + WAFER_R_OUTER}
                y2={WAFER_CY}
                stroke="url(#wafer-scan-grad)"
                strokeWidth="3"
              />
              <circle cx={WAFER_CX} cy={WAFER_CY} r="6" fill="#22d3ee" />
            </g>
          </svg>
        ) : null}
      </div>

      <figcaption className="wafer-diagram__foot">
        <div className="wafer-diagram__legend">
          <span><i className="is-ref" />参考外缘</span>
          <span><i className="is-det" />检测铜边</span>
          <span><i className="is-vec" />法向测距采样</span>
        </div>
        <p className="wafer-diagram__note">
          AI 生成 · 电镀晶圆去边示意样本（检测叠加用于说明法向测距原理，非实机测量值）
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
