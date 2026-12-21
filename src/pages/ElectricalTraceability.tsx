import { useState } from 'react'
import { siteAsset } from '../lib/media'

const assetBase = siteAsset('electrical/traceability/')

const signalPath = [
  { name: '传感器 A', detail: '到位信号输出' },
  { name: '连接器 X2', detail: '母头 1 号位 ⇄ 公头 1 针' },
  { name: '端子排 X1:03', detail: '现场侧 ⇄ 柜内侧' },
  { name: 'PLC DI-01', detail: '数字量输入' },
] as const

const connections = [
  { wire: 'W-001', from: '传感器 A 输出端', to: 'X2 母头 1 号位' },
  { wire: 'W-002', from: 'X2 公头 1 针', to: 'X1:03 现场侧' },
  { wire: 'W-003', from: 'X1:03 柜内侧', to: 'PLC DI-01' },
] as const

type WiringDrawing = Readonly<{
  image: string
  title: string
  description: string
  alt: string
}>

const diagrams = [
  {
    image: 'connector.png',
    title: '公母头与针脚',
    description: '公头和母头各自画出。沿 W-001、W-002 可查到各自所接的那一半和接点。',
    alt: '原图连接器局部及 X2 配对示意。W-001 接母头 1 号位，W-002 接配对的公头 1 针。',
  },
  {
    image: 'terminal.png',
    title: '端子排点位',
    description: '定位到 X1 的第 03 点，可以核对现场侧进线和柜内侧出线。',
    alt: '端子排局部标出 X1:03，现场侧接 W-002，柜内侧接 W-003。',
  },
  {
    image: 'plc-input.png',
    title: '从通道反向查线',
    description: '从 PLC DI-01 查到 W-003，再沿端子点位和接头针脚追到现场传感器。',
    alt: 'PLC 输入图局部标出 DI-01 及其接线 W-003，对应示例信号传感器 A 到位。',
  },
] as const

const gallery = [
  {
    image: 'cabinet-layout.png',
    title: '电气柜布置',
    description: '从柜内安装位置和器件分区出发，定位原理图对应的实体部件。',
    alt: '电气柜和安装区域布置图，显示不同区域中的器件轮廓。',
  },
  {
    image: 'main-power.png',
    title: '主回路与分支',
    description: '从进线和保护器件出发，沿主回路查看供电如何分到各支路。',
    alt: '主回路局部图，进线通过保护器件分配到多条支路。',
  },
  {
    image: 'control-power.png',
    title: '控制电源分配',
    description: '先定位电源转换部分，再从输出侧沿分支追查供电去向。',
    alt: '控制电源转换和输出侧各条分支的图形。',
  },
  {
    image: 'drive-circuit.png',
    title: '驱动器与电机接线',
    description: '分开查看驱动器进线、控制端和电机出线，核对每条线接在哪一侧。',
    alt: '两组驱动器、电机和外围线路的接线图。',
  },
  {
    image: 'plc-overview.png',
    title: 'PLC 接线总览',
    description: '先定位 PLC 和对应接线模块，再回到各信号图页查看端口细节。',
    alt: 'PLC 与多个接线模块的图形，显示导线与模块接点。',
  },
  {
    image: 'serial-bus.png',
    title: 'RS-485 接线',
    description: '沿通信线定位接口，再查每段线缆接入和引出的位置。',
    alt: 'RS-485 局部接线图，显示通信导线、接口与引线。',
  },
  {
    image: 'remote-io.png',
    title: '现场 I/O 接线',
    description: '对照模块端口与现场引线。跨页追踪需结合完整图纸中的引用标识。',
    alt: '现场 I/O 模块的端口和外部信号引线。',
  },
  {
    image: 'field-connectors.png',
    title: '现场连接器',
    description: '逐个画出连接器和针脚接点，查线时可以核对是哪个接口的哪个点。',
    alt: '成组的连接器正面符号、针脚接点和上方的引线。',
  },
  {
    image: 'terminal-strip.png',
    title: '端子排分组',
    description: '以端子所在组和点位为起点，分别追查柜内和现场两侧的接线。',
    alt: '多组端子排接点和向两侧引出的导线。',
  },
] as const

function DrawingGrid({ drawings, width, height, active, select }: { active?: number; select?: (index: number) => void; drawings: readonly WiringDrawing[]; width: number; height: number }) {
  return (
    <div className="electrical-trace__figures">
      {drawings.map((drawing, i) => (
        <figure key={drawing.image} data-highlight={active === i}>
          {select && <button type="button" className="wire-choice" aria-pressed={active === i} onClick={() => select(i)}>{connections[i]?.wire} · {drawing.title}</button>}
          <a href={`${assetBase}${drawing.image}`} aria-label={`放大查看${drawing.title}`} target="_blank" rel="noreferrer">
            <img src={`${assetBase}${drawing.image}`} alt={drawing.alt} width={width} height={height} loading="lazy" decoding="async" />
          </a>
          <figcaption>
            <strong>{drawing.title}</strong>
            <p>{drawing.description}</p>
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

export function DrawingPdfLink() {
  return (
    <a className="primary-action" href={assetBase + 'wiring-traceability.pdf'} target="_blank" rel="noreferrer">
      <span>脱敏 PDF（{diagrams.length + gallery.length} 页）</span><span aria-hidden="true">↗</span>
    </a>
  )
}

export function ElectricalDrawings() {
  return (
    <section className="electrical-trace__gallery" aria-labelledby="wiring-gallery-title">
      <header className="electrical-section__header">
        <div>
          <p className="eyebrow">01 · 脱敏图纸</p>
          <h2 id="wiring-gallery-title">设计图纸</h2>
        </div>
        <p>共 {gallery.length} 张，点击图纸可放大查看。</p>
      </header>
      <DrawingGrid drawings={gallery} width={1440} height={900} />
    </section>
  )
}

export function ElectricalTraceability() {
  const [active, select] = useState(0)
  const wire = connections[active]!
  return (
    <section id="wiring-trace" className="electrical-section electrical-trace" aria-labelledby="wiring-trace-title" data-motion-reveal>
      <header className="electrical-section__header">
        <div>
          <p className="eyebrow">02 · 接线示例</p>
          <h2 id="wiring-trace-title" tabIndex={-1}>逐线追溯</h2>
        </div>
        <p>每根导线单独编号，图纸标清两端。跨页时同一根线沿用同一个线号，经过端子或插接件接出的另一根线有自己的线号。</p>
      </header>

      <div className="electrical-trace__path">
        <h3>以「传感器 A 到位」为例</h3>
        <ol className="electrical-trace__nodes" aria-label="信号从传感器到 PLC 的路径">
          {signalPath.map((node, i) => (
            <li key={node.name} data-highlight={i === active || i === active + 1}>
              <strong>{node.name}</strong>
              <span>{node.detail}</span>
            </li>
          ))}
        </ol>
        <table className="electrical-trace__table">
          <caption>逐线接线表 · 选择线号，联动查看两端和图纸</caption>
          <thead>
            <tr><th scope="col">线号</th><th scope="col">起点</th><th scope="col">终点</th></tr>
          </thead>
          <tbody>
            {connections.map((connection, i) => (
              <tr key={connection.wire} data-highlight={i === active}>
                <th scope="row"><button type="button" className="wire-choice" aria-pressed={active === i} onClick={() => select(i)}>{connection.wire}</button></th>
                <td>{connection.from}</td>
                <td>{connection.to}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="electrical-trace__drawings">
        <p className="electrical-trace__note">以下三张图取自设计图纸，线号、端子、针脚和功能文字均为示例标注。</p>
        <p className="wire-result" aria-live="polite">{wire.wire} · {wire.from} → {wire.to}
          <a href={assetBase + diagrams[active]!.image} target="_blank" rel="noreferrer">查看对应图纸 ↗</a>
        </p>
        <DrawingGrid drawings={diagrams} active={active} select={select} width={1080} height={580} />
      </div>

      <aside className="electrical-trace__routing" aria-labelledby="wiring-routing-title">
        <h3 id="wiring-routing-title">后续设想 · 三维布线与线长查询</h3>
        <p>项目规模扩大后，可以沿用线号和两端的接线点标识，把原理图接线数据关联到 3D 柜体模型。补齐器件位置、接线点和布线路径后，可按线号查询走线路径长度，再结合端接和预留量确定下料长度。</p>
      </aside>
    </section>
  )
}
