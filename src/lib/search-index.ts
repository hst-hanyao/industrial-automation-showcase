import { experiments } from '../data/experiments'
import { engineeringCases } from '../data/engineering-cases'
import { fieldPrinciples } from '../data/field-principles'
import { demos, primaryPages } from '../data/navigation'
import { getPublishedNotes } from './notes/catalog'
import { getNoteModule } from './notes/types'

export interface SearchHit {
  title: string
  to: string
  group: string
  keywords: string
  external?: boolean
}

const notes = getPublishedNotes().map(note => ({
  title: note.title,
  group: '笔记 · ' + getNoteModule(note.moduleId).shortName,
  to: '/learn/' + note.moduleId + '/' + note.slug,
  keywords: [note.summary, ...note.tags].join(' '),
}))
const pages = primaryPages.map(page => ({ ...page, group: '页面' }))
const entries: SearchHit[] = [
  ...notes,
  ...pages,
  ...experiments.map(({ title, to, keywords }) => ({ title, to, keywords, group: '探索实验室' })),
  { title: '逐线追溯', to: '/electrical?section=wiring-trace', group: '电气设计', keywords: '接线案例 线号 W-001 W-002 W-003 X2 X1:03 DI-01' },
  ...engineeringCases.map(item => ({
    title: item.shortTitle, to: '/cases?case=' + item.id, group: '排查案例',
    keywords: [item.title, item.category, item.summary, item.badge].join(' '),
  })),
  ...fieldPrinciples.map(item => ({
    title: item.title, to: '/cases?section=principle-' + item.index,
    group: '排查方法', keywords: item.badge + ' ' + item.summary,
  })),
  ...demos.map(item => ({ ...item, group: '3D 演示', external: true })),
  { title: '运动控制与轴状态核对', to: '/hmi?section=motion-call-chain', group: '工程能力', keywords: 'ZAux 插补 缓冲 停止 复位' },
  { title: '按下开阀，为什么还没动作？', to: '/?tour=valve', group: '教学推演', keywords: 'PLC 许可不足 正常执行 反馈 单步 推演' },
  { title: 'PLC 操作流程', to: '/plc?view=operations', group: 'PLC', keywords: '旋转定位 工艺泵启停 配方接收' },
  { title: '三轴和泵的控制功能块', to: '/plc?section=plc-control-design', group: 'PLC', keywords: 'FB_AxisPanasonic FB_AxisYaskawa FB_YaskawaHomeCoE FB_MagPump FB_DosingPump FB_DosingChannel F_BuildDose FB_ModbusChannel FB_TcpPassthroughClient 松下 安川 磁悬浮泵 加液泵' },
  { title: '腔室如何读取上位机命令', to: '/plc?section=plc-interlock-handoff&module=command', group: 'PLC', keywords: 'FB_Chamber ACT_HostCommand Chamber_Command GVL_HMI stCH1Command 命令采样' },
  { title: '参数从编辑区到持久存储', to: '/plc?section=plc-interlock-handoff&module=parameters', group: 'PLC', keywords: 'ACT_SaveAxisParam ACT_SaveAlarmParam ACT_WritePersistentData ACT_AxisPosition 参数保存 持久化 bAtHome' },
  { title: 'A 至 D 四级报警如何锁存', to: '/plc?section=plc-interlock-handoff&module=alarm', group: 'PLC', keywords: 'FB_Chamber_Alarm Chamber_AlarmState bAlarmReset ACT_RealTimeAlarm ErrorA ErrorB ErrorC ErrorD' },
  { title: '谁拥有本扫控制权', to: '/plc?section=plc-interlock-handoff&module=interlock', group: 'PLC', keywords: 'ACT_ManageMode E_ChamberMode bReqOnline bReqOffline bReqSemiAuto bReqManual 模式仲裁 互锁' },
  { title: '一次手动动作如何分派', to: '/plc?section=plc-interlock-handoff&module=manual', group: 'PLC', keywords: 'FB_Chamber_Manual bLoadMode 手动控制' },
  { title: '两种模式如何接收单次配方', to: '/plc?section=plc-interlock-handoff&module=auto', group: 'PLC', keywords: 'FB_Chamber_Auto Chamber_Recipe bAutoStart bAutoStop bNewRecipe bRecipeAccepted SemiAuto 配方握手' },
  { title: '设备快照如何变成 HMI 状态包', to: '/plc?section=plc-interlock-handoff&module=state-publish', group: 'PLC', keywords: 'StatePublish ACT_PublishHMI OutputMapping HMI_State udiSequenceBegin udiSequenceEnd TestAndSet bCH1AxisStateLock bCH1PumpStateLock' },
  { title: '物理 I/O 通道表（InputMapping / OutputMapping）', to: '/plc?section=plc-interlock-handoff&module=io-mapping', group: 'PLC', keywords: 'InputMapping OutputMapping IO_List GVL_IO Chamber_Input Chamber_Output OutputDO_ChannelNumber 通道映射' },
  { title: 'TwinCAT PLC 脱敏示例源码浏览', to: '/plc?section=plc-source-browser', group: 'PLC', keywords: 'ST 源码 PlcDemo POU1ms_Motion POU2ms_Logic POU1ms_Com GVL_Task GVL_HMI' },
  { title: 'PackML 状态机', to: '/plc?view=packml', group: 'PLC', keywords: '设备状态' },
  { title: 'TwinCAT 多任务控制案例复盘', to: '/plc/case', group: 'PLC', keywords: '任务周期' },
  { title: '晶圆去边 15 张讲解图（OpenCvSharp）', to: '/vision?section=wafer-edge', group: '机器视觉', keywords: '晶圆 去边 EBR 15张 合成样本 灰度化 高斯滤波 双圆ROI 环带掩膜 阈值分割 闭运算 轮廓提取 双圆拟合 Huber 31.05 PASS' },
  { title: 'OpenCvSharp 76 项原子算子工作台', to: '/vision?engine=opencv', group: '机器视觉', keywords: 'OpenCvSharp 4.13 76 原子算子 海康 相机 流程设置 标定 配方' },
  { title: 'HALCON 24.11 离线工作台与 282 项算子目录', to: '/vision?engine=halcon', group: '机器视觉', keywords: 'HALCON 24.11.1 Steady 249 33 282 离线工作台 离线ROI 示教 114/114 配方引擎' },
]

function normalize(value: string) {
  return value.toLowerCase().replace(/[\s-]/g, '')
}

export function searchSite(input: string): readonly SearchHit[] {
  const query = normalize(input)
  if (!query) return [...notes.slice(0, 5), ...pages]
  const titles: SearchHit[] = []
  const related: SearchHit[] = []
  for (const item of entries) {
    if (normalize(item.title).includes(query)) titles.push(item)
    else if (normalize(item.group + ' ' + item.keywords).includes(query)) related.push(item)
  }
  return [...titles, ...related]
}
