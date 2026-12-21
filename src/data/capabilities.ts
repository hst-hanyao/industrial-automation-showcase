export const capabilityIds = ['hmi', 'plc', 'motion', 'vision'] as const

export type CapabilityId = (typeof capabilityIds)[number]

export type EvidenceKind = 'project' | 'review' | 'design'

export interface MediaAsset {
  readonly file: string
  readonly alt: string
  readonly caption: string
  readonly width: number
  readonly height: number
}

export interface EvidenceSection {
  readonly id: string
  readonly kind: EvidenceKind
  readonly eyebrow: string
  readonly title: string
  readonly summary: string
  readonly points: readonly string[]
  readonly code?: readonly string[]
  readonly media?: readonly MediaAsset[]
  readonly diagram?: 'projection' | 'tasks' | 'state' | 'axes' | 'stops' | 'pipeline' | 'wafer'
}

export interface Capability {
  readonly id: CapabilityId
  readonly order: string
  readonly route: `/${CapabilityId}`
  readonly shortName: string
  readonly title: string
  readonly lead: string
  readonly proofLine: string
  readonly accent: string
  readonly accentSoft: string
  readonly tags: readonly string[]
  readonly heroMedia?: MediaAsset
  readonly sections: readonly EvidenceSection[]
  readonly primaryDocument?: {
    readonly title: string
    readonly lead: string
    readonly proofLine: string
  }
}

export const evidenceLabels: Record<EvidenceKind, string> = {
  project: '项目实践',
  review: '控制案例复盘',
  design: '设计说明',
}

export const capabilities: readonly Capability[] = [
  {
    id: 'hmi',
    order: '01',
    route: '/hmi',
    shortName: '上位机',
    title: '上位机与运动控制',
    lead: '以晶圆电镀设备的 WPF 源码为起点，追踪界面事件、业务方法、数据库访问与 ADS 状态回读。',
    proofLine: 'WPF 源码 + 四条调用链 + 界面截图',
    accent: '#2563eb',
    accentSoft: '#64748b',
    tags: ['WPF', 'Beckhoff ADS', 'SQLite', 'SQL Server'],
    heroMedia: {
      file: 'hmi-dashboard.png',
      alt: '晶圆电镀设备上位机总览页面，包含设备状态、工艺参数、趋势和报警区域',
      caption: '设备总览 · 项目界面',
      width: 1588,
      height: 894,
    },
    sections: [
      {
        id: 'implementation-boundaries',
        kind: 'project',
        eyebrow: '运行与仿真',
        title: '界面、数据来源与模拟模式',
        summary: '以界面截图和源码调用链说明控件、数据绑定与运行模式。',
        points: [
          '自动流程截图展示任务状态和四个操作入口的布局。',
          '机器人调试与取放演示使用本地模拟。',
          'ADS 客户端连接控制器，Mock 客户端提供本地模拟数据。',
          '主程序集包含仪表、趋势和管路控件。数据绑定路径可在状态读取调用链中查看。',
        ],
      },
      {
        id: 'buffering',
        kind: 'design',
        eyebrow: '数据采集',
        title: '高频曲线采样的双缓冲设计',
        summary: '设计说明介绍如何用 PLC 双缓冲和上位机成组读取组织高频采样。',
        points: [
          'PLC 写入当前缓冲区，上位机按批读取已提交的缓冲区。',
          '完整标志标记提交时点，序号标识批次，覆盖保护避免读取中途被改写。',
        ],
      },
    ],
  },
  {
    id: 'plc',
    order: '02',
    route: '/plc',
    shortName: 'PLC',
    title: 'TwinCAT 多任务控制案例复盘',
    lead: '从任务入口追踪模式命令、设备状态机和动作步骤，梳理 TwinCAT 多任务控制工程的任务划分与适用范围。',
    proofLine: '控制工程源码 + 调用链复盘 + 工程设计说明',
    accent: '#52657f',
    accentSoft: '#64748b',
    tags: ['TwinCAT', 'IEC 61131-3', 'PackML', 'FB_Chamber', 'ADS 状态包'],
    primaryDocument: {
      title: 'PLC 程序框架',
      lead: '以脱敏示例工程（PlcDemo）为例，查看命令接收、ABCD 四层报警、手动转发、逐动作互锁、Auto 示例、状态发布、整机 0..16 IO 映射、Control 层四类设备功能块与 61 个 ST 源码文件。',
      proofLine: '命令/报警/手动/互锁/Auto/状态发布/IO映射 + Control 层四类功能块 + PackML + 61 个 ST 源码',
    },
    sections: [
      {
        id: 'tasks',
        kind: 'review',
        eyebrow: '任务架构',
        title: '三条任务对应三种时间尺度',
        summary: '数字越小优先级越高。快速控制、业务服务与可视化刷新被放入不同周期，源码复盘从各任务入口按真实调用顺序展开。',
        points: [
          '2 ms：读输入、算逻辑、写输出，并刷新夹具与输送设备块。',
          '10 ms：HMI、报警、导航、模式、Recipe 与系统诊断。',
          '200 ms：TwinCAT Visualization 页面变量绑定与刷新。',
        ],
        code: ['MAIN_Fast_2ms', 'MAIN_Normal_10ms', 'VisuElems.Visu_Prg'],
        diagram: 'tasks',
      },
      {
        id: 'fast-chain',
        kind: 'review',
        eyebrow: '快速控制链',
        title: '2 ms 入口保持读、算、写骨架',
        summary: '顶层入口只做输入投影、逻辑调用和输出投影；设备逻辑再进入全局夹具与输送实例。这段源码展示周期调用关系。',
        points: [
          'Act_Inputs() 与 Act_Outputs() 每周期被调用。',
          '案例将 IO 映射主体写在注释中，用来展示映射位置。',
          '物理 IO 映射按设备点表与通道配置建立。',
        ],
        code: ['Act_Inputs();', 'MAIN_Logic();', 'Act_Outputs();'],
      },
      {
        id: 'state-machine',
        kind: 'review',
        eyebrow: '调用关系',
        title: '整机请求进入设备模式，再进入工艺步骤',
        summary: 'HMI 请求先写入系统命令；夹具与输送设备读取请求，由 SysStep 选择 Home、Manual 或 Auto，再由动作步骤执行具体序列。',
        points: [
          '整机命令、设备模式、工艺步骤是可复用的三层骨架。',
          '跨任务状态需要唯一写入者和完整快照。',
          '这条调用链展示模式选择和动作分派，设备回零与停止行为由实际控制策略定义。',
        ],
        code: ['MAIN_MoldSwitch → RqSys*', 'APP_Clamp / APP_Conv → SysStep', 'HomeStep / ManualStep / AutoStep'],
        diagram: 'state',
      },
      {
        id: 'audit',
        kind: 'review',
        eyebrow: '源码核对',
        title: '案例中的 IO、停止与模式处理',
        summary: '对照源码记录 IO 映射位置、停止调用、模式来源及周期执行关系。',
        points: [
          '案例在注释中展示 IO 映射，仿真反馈走同一条状态路径。',
          'aMoveOff 撤销 Execute。对 TwinCAT Tc2_MC2 运动命令，Execute 下降沿不会中断已启动的动作。还要核对底层停止调用、轴状态和实际速度，才能确认停稳。',
          '模式请求从多个入口写入，回零逻辑与 Recipe 文件读写各有独立入口。',
          'MAIN_HMI() 在 10 ms 入口的同一扫描内执行两次。',
        ],
      },
      {
        id: 'production-target',
        kind: 'design',
        eyebrow: '工程接口设计',
        title: '任务、命令与配方的接口设计',
        summary: '接口设计以任务分层为基础，定义 IO 镜像、命令握手、状态快照、错误处理、步骤超时、停止层级及配方切换规则。',
        points: [
          '命令包含请求号、确认、完成、拒绝与错误上下文。',
          '步骤同时说明完成条件、超时条件和中止行为。',
          'Recipe 先进入 staging，校验后再原子切换。',
        ],
      },
    ],
  },
  {
    id: 'motion',
    order: '03',
    route: '/motion',
    shortName: '运动控制',
    title: '运动控制应用与轴状态核对',
    lead: '以正运动 ZMotion SDK 为例，梳理点动、绝对定位、多轴协调、停止调用与轴状态回读。',
    proofLine: '控制器调用链 + 轴状态语义 + 信号核对方法',
    accent: '#0e7490',
    accentSoft: '#466778',
    tags: ['ZMotion SDK', '点动', 'ADDAX', '轴诊断', 'Rapidstop'],
    heroMedia: {
      file: 'motion-code-runtime.svg',
      alt: '运动控制核心代码、控制器调用链和运行界面组合图',
      caption: '展示材料 / 控制器调用链',
      width: 1400,
      height: 820,
    },
    sections: [
      {
        id: 'call-chain',
        kind: 'review',
        eyebrow: '控制器调用链',
        title: '界面事件必须追到底层 ZAux_* 返回值',
        summary: '业务层负责参数与状态判断，控制器实现把动作映射到 SDK。统一接口可以隔离品牌差异，但不能吞掉原生返回值和错误上下文。',
        points: [
          '界面命令 → 运动服务 → 控制器 → 原生 SDK。',
          '连接、参数、轴故障与命令拒绝都回到状态层。',
          '界面只显示控制器反馈，不根据点击动作猜测运动结果。',
        ],
        code: [
          'ZAux_Direct_SetSpeed(handle, axis, speed)',
          'ZAux_Direct_Single_MoveAbs(handle, axis, target)',
          'Check(result, commandContext)',
        ],
        media: [
          {
            file: 'motion-code-runtime.svg',
            alt: '运动控制 C# 包装层、ZAux 调用与运行状态组合图',
            caption: '控制案例复盘 / 调用链材料',
            width: 1400,
            height: 820,
          },
        ],
      },
      {
        id: 'axes-buffer',
        kind: 'review',
        eyebrow: '插补与缓冲',
        title: '先建立轴组，再下发插补与缓冲事件',
        summary: '多轴联动不是同时发出多个单轴 Move。轴通过 ADDAX 进入同一插补组，路径段和输出事件再按控制器缓冲顺序执行。',
        points: [
          '轴号、重复映射和控制器状态在流程开始前检查。',
          '完成或异常退出时释放轴组，避免继承旧映射。',
          '缓冲输出与路径位置关联，不用上位机定时器估算后切 IO。',
        ],
        diagram: 'axes',
      },
      {
        id: 'stop-semantics',
        kind: 'review',
        eyebrow: '停止方式',
        title: '正常停止、快速停止与复位',
        summary: '正常停止与快速停止使用不同控制器调用；停止后的状态、复位条件和设备安全链需分别确认。',
        points: [
          '正常停止：ZAux_Direct_Single_Cancel，按受控方式结束当前运动。',
          '快速停止：ZAux_Direct_Rapidstop，随后要求明确复位与重新启动条件；安全停止需由独立安全系统和现场验证保障。',
          '停止行为通过返回码、轴状态和控制器反馈确认。',
        ],
        code: ['Stop → ZAux_Direct_Single_Cancel', 'EmergencyStop → ZAux_Direct_Rapidstop'],
        diagram: 'stops',
      },
      {
        id: 'verification',
        kind: 'design',
        eyebrow: '控制器诊断',
        title: '控制器调用与反馈核对方法',
        summary: '这份核对方法按 SDK 接口、控制器状态和异常恢复三个层次组织。',
        points: [
          '核对 Native DLL 导出函数、平台位数和 SDK 版本。',
          '用控制器返回码、轴反馈和缓冲状态追踪每次指令。',
          '故障与中止路径按状态变化记录，便于关联命令和反馈。',
        ],
      },
    ],
  },
  {
    id: 'vision',
    order: '03',
    route: '/vision',
    shortName: '机器视觉',
    title: 'OpenCV & HALCON 工业视觉工作台',
    lead: '对照 OpenCvSharp 4.13 与 HALCON 24.11.1 Steady 两套工作台，查看相机采集接口、算子库、配方编排和标定流程。',
    proofLine: '工作台工程 + 76项原子方法 + HALCON算子库 + 标定验证',
    accent: '#59677c',
    accentSoft: '#59677c',
    tags: ['OpenCvSharp 4.13', 'HALCON 24.11', 'Hikvision SDK', '标定', '检测流程'],
    heroMedia: {
      file: 'vision-workbench.png',
      alt: '机器视觉流程设置页面，包含步骤列表、方法库、参数和配方区域',
      caption: '视觉工作台 · 项目界面',
      width: 1588,
      height: 894,
    },
    sections: [
      {
        id: 'wafer-edge',
        kind: 'project',
        eyebrow: '晶圆边缘检测',
        title: '晶圆外缘去边（EBR）双圆检测',
        summary: '本例使用 AI 合成晶圆图，在 OpenCvSharp 工作台离线计算。去边环、铜区和载台呈现三层灰度，单一阈值难以兼顾内外缘。展示流程从灰度化起步，经高斯滤波、双圆 ROI 环带裁剪、双阈值与形态学闭运算，分别提取外缘与铜边轮廓并采用 Huber IRLS 稳健双圆拟合计算去边宽度。',
        points: [
          '本例按两个拟合半径之差判断宽度。要判断全周均匀性，还需沿不同角度采样局部宽度。',
          '外圆（T = 85）与 EBR 亮环（T = 185 + RingMask）双分支独立分割，避免芯片微网格噪点干扰内沿提取。',
          'Huber IRLS 降低缺口与毛刺对拟合的影响。样本记录的去边宽度为 31.05 px，落在示例区间 [25, 45] px 内，判定 PASS。',
        ],
        diagram: 'wafer',
      },
      {
        id: 'workbench',
        kind: 'project',
        eyebrow: '复用工作台',
        title: '方法、参数、配方与执行流程分离',
        summary: '输入、标定、预处理、轮廓、配准、距离统计、判定和记录都是独立节点，由流程配方决定顺序，不把视觉能力写成一个巨型按钮。',
        points: [
          '方法只接收声明的输入，并把结果写入上下文变量。',
          '流程步骤、启用状态和参数可独立配置。',
          '中间图、输出变量和最终判定保留可解释记录。',
        ],
        diagram: 'pipeline',
      },
      {
        id: 'distance',
        kind: 'project',
        eyebrow: '算法验证',
        title: '沿参考轮廓法向输出带符号距离',
        summary: '配准后沿参考曲线采样法向，与检测外缘求交并计算带符号距离；统计结果交给独立判定节点，不在绘图层中暗藏结论。',
        points: [
          '参考轮廓、检测轮廓与采样点保持各自数据角色。',
          '输出可包含 shift、IQR、min、max、mean 与标准差。',
          '阈值和判定条件属于配方，不硬编码在可视化控件中。',
        ],
        code: [
          'Align(referenceContour, detectedContour)',
          'MeasureSignedNormalDistances(alignedEdges)',
          'PublishStatistics(context)',
        ],
      },
      {
        id: 'halcon-direction',
        kind: 'project',
        eyebrow: '离线工作台',
        title: 'HALCON 24.11 离线工作台与配方引擎',
        summary: 'HALCON 工作台提供 249 个原生二维算子与 33 个组合方法。2026 年 10 月的 114 项离线测试全部通过，范围不含现场联调。离线 ROI 示教图可在上方切换「HALCON 配方工作台」查看原尺寸。',
        points: [
          '步骤声明输入图像、参数类型和输出变量，配方存储与校验解耦。',
          '支持多帧策略、条件跳转与样本可行性验证，解耦 UI 与底层 HOperatorSet。',
          '相机接口及标定能力保留；真实相机、PLC 联调与现场精度验收待完成。',
        ],
      },
    ],
  },
] as const

export function getCapability(id: CapabilityId): Capability {
  const capability = capabilities.find((item) => item.id === id)

  if (!capability) {
    throw new Error(`Unknown capability: ${id}`)
  }

  return capability
}

export function getCapabilityNeighbors(id: CapabilityId): {
  readonly previous: Capability
  readonly next: Capability
} {
  const pages = capabilities.filter(item => item.id !== 'motion')
  const current = id === 'motion' ? 'hmi' : id
  const index = pages.findIndex(item => item.id === current)
  return {
    previous: pages[(index + pages.length - 1) % pages.length]!,
    next: pages[(index + 1) % pages.length]!,
  }
}

export const localMediaFiles = [
  'hmi-dashboard.png',
  'hmi-device-map.png',
  'hmi-plating-chamber.svg',
  'hmi-auto-process.png',
  'hmi-recipe.png',
  'hmi-alarm-event.png',
  'hmi-ads-code.png',
  'motion-code-runtime.svg',
  'vision-workbench.png',
  'halcon-offline-roi.png',
  'wafer-ebr-sample.webp',
  'wafer-ebr-detected.webp',
  'opencv-wafer-inspection.webp',
  'wafer-steps/01-gray.webp',
  'wafer-steps/02-blur.webp',
  'wafer-steps/03-roi-outer.webp',
  'wafer-steps/04-roi-inner.webp',
  'wafer-steps/05-ring-mask.webp',
  'wafer-steps/06-th-outer.webp',
  'wafer-steps/07-morph-outer.webp',
  'wafer-steps/08-th-ebr.webp',
  'wafer-steps/09-mask-ebr.webp',
  'wafer-steps/10-morph-ebr.webp',
  'wafer-steps/11-contours.webp',
  'wafer-steps/12-fit-outer.webp',
] as const
