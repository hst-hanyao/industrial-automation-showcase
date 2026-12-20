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

const waferViews = [
  {
    id: 'detected',
    label: '实测检测结果',
    media: {
      file: 'wafer-ebr-detected.webp',
      alt: 'OpenCvSharp 工作台从灰度化起步实际运行输出的双圆拟合去边检测图，青色外圆贴合硅片外缘、亮绿色内圆贴合铜纹边界',
      caption: 'OpenCvSharp 实测输出 · 双圆拟合结果图（1024 × 1024）',
      width: 1024,
      height: 1024,
    },
    description: '由本工程 OpenCvSharp 4.13 工作台从「灰度化」起实际运行 24 步双圆拟合流程输出，无任何前端手绘叠加。',
  },
  {
    id: 'workbench',
    label: '软件实跑截图',
    media: {
      file: 'opencv-wafer-inspection.webp',
      alt: 'OpenCvSharp 视觉调试界面实跑截图，左侧流程从灰度化开始全部显示完成，右侧并排显示实际输入与双圆输出图',
      caption: 'OpenCvSharp 工作台 · 视觉调试界面实跑截图（1440 × 860）',
      width: 1440,
      height: 860,
    },
    description: '实际运行「晶圆外缘去边双圆检测」配方（起始步骤：灰度化），在临时数据库与离线单图模式下采集。',
  },
  {
    id: 'raw',
    label: '全明模拟原图',
    media: {
      file: 'wafer-ebr-sample.webp',
      alt: 'AI 生成的 300 mm 全明均匀打光铜电镀完成晶圆外缘去边（EBR）俯视原图',
      caption: 'AI 生成 · 全明打光电镀铜晶圆去边原图（1024 × 1024）',
      width: 1024,
      height: 1024,
    },
    description: 'AI 生成的同轴/穹顶全明均匀打光 300 mm 晶圆样本原图，用作上述检测流程的输入。',
  },
] as const satisfies readonly {
  readonly id: string
  readonly label: string
  readonly media: MediaAsset
  readonly description: string
}[]

const waferMetrics = [
  { label: '外圆半径', value: '439.14 px', note: 'RMS 0.532 px · 357.5°' },
  { label: '铜边半径', value: '408.08 px', note: 'RMS 1.126 px · 357.5°' },
  { label: '去边宽度', value: '31.05 px', note: '闭区间 [25, 45] px' },
  { label: '范围判定', value: 'PASS', note: 'True（通过）' },
] as const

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
  const [viewId, setViewId] = useState<(typeof waferViews)[number]['id']>('detected')
  const current = waferViews.find((item) => item.id === viewId) ?? waferViews[0]
  const isWide = current.media.width > current.media.height

  return (
    <figure className="wafer-diagram" aria-label="晶圆外缘去边 OpenCvSharp 双圆拟合检测结果">
      <div className="wafer-diagram__bar">
        <div className="wafer-diagram__modes" role="group" aria-label="切换晶圆检测视图">
          {waferViews.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === current.id}
              onClick={() => setViewId(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <ImageViewer media={current.media} description={current.description} />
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

      <dl className="wafer-diagram__metrics" aria-label="OpenCvSharp 实测结果">
        {waferMetrics.map((metric) => (
          <div key={metric.label}>
            <dt>{metric.label}</dt>
            <dd className={metric.value === 'PASS' ? 'is-pass' : undefined}>{metric.value}</dd>
            <small>{metric.note}</small>
          </div>
        ))}
      </dl>

      <figcaption className="wafer-diagram__foot">
        <div className="wafer-diagram__legend">
          <span><i className="is-ref" />青色拟合外圆</span>
          <span><i className="is-det" />绿色拟合铜边</span>
          <span><i className="is-flow" />流程首步：灰度化</span>
        </div>
        <p className="wafer-diagram__note">
          原图为 AI 生成全明打光晶圆样本；双圆检测图、界面截图与数值均由本工程 OpenCvSharp 工作台从「灰度化」起实际运行产出。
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
