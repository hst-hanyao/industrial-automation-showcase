import type { CSSProperties } from 'react'
import type { EvidenceSection } from '../data/capabilities'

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
    <div className="stops-diagram" role="img" aria-label="正常停止和急停的不同控制语义">
      <article><span>受控停止</span><strong>Single_Cancel</strong><small>取消当前运动 / 受控结束</small></article>
      <div aria-hidden="true">≠</div>
      <article><span>快速停止</span><strong>Rapidstop</strong><small>快速停止 / 锁定 / 复位</small></article>
    </div>
  )
}

function WaferDiagram() {
  return (
    <div className="wafer-diagram" role="img" aria-label="晶圆参考外缘、检测外缘与法向距离测量示意">
      <div className="wafer-diagram__plate">
        <i className="wafer-diagram__reference" />
        <i className="wafer-diagram__detected" />
        <i className="wafer-diagram__scan" />
      </div>
      <div className="wafer-diagram__legend">
        <span><i />参考边缘</span>
        <span><i />检测边缘</span>
        <span><i />法向距离</span>
      </div>
    </div>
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
