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
  { title: 'PLC 操作流程', to: '/plc?view=operations', group: 'PLC', keywords: '开阀 手动 控制' },
  { title: 'Control 层四类设备功能块设计', to: '/plc?section=plc-control-design', group: 'PLC', keywords: 'FB_AxisPanasonic FB_AxisYaskawa FB_YaskawaHomeCoE FB_MagPump FB_DosingPump FB_DosingChannel FB_ModbusChannel FB_TcpPassthroughClient FB_Valve 松下 安川 磁悬浮泵 加液泵 阀门' },
  { title: '腔室命令接收与原位确认（Command）', to: '/plc?section=plc-interlock-handoff&module=command', group: 'PLC', keywords: 'FB_Chamber_HostCommand Chamber_Command GVL_HMI R_TRIG 43路 原位二次确认 bReset bAlarmReset bAutoStart bAutoStop' },
  { title: '腔室四层报警检测与单腔复位（Alarm）', to: '/plc?section=plc-interlock-handoff&module=alarm', group: 'PLC', keywords: 'FB_Chamber_Alarm Chamber_AlarmState ErrorA ErrorB ErrorC ErrorD 64路 aErrorARealtime bAlarmReset ACT_CheckPermitLost' },
  { title: '腔室手动命令转发与退出撤回（Manual）', to: '/plc?section=plc-interlock-handoff&module=manual', group: 'PLC', keywords: 'FB_Chamber_Manual FB_DosingManual 互斥转发 退出撤回 停止优先 bEnable 100ms SetStart' },
  { title: '腔室逐动作互锁与许可边界（Interlock）', to: '/plc?section=plc-interlock-handoff&module=interlock', group: 'PLC', keywords: 'FB_Chamber_Interlock 40项许可 bManualLicensing 执行许可' },
  { title: '腔室自动流程示例与双入口仲裁（Auto）', to: '/plc?section=plc-interlock-handoff&module=auto', group: 'PLC', keywords: 'FB_Chamber_Auto 800 900 bUnitAutoStart bAutoStart bAutoStop 绝对定位 bStartAccepted Busy Done tAcceptTimeout tMoveTimeout 定位超时' },
  { title: '腔室跨任务快照与状态发布（StatePublish）', to: '/plc?section=plc-interlock-handoff&module=state-publish', group: 'PLC', keywords: 'FB_Chamber_StatePublish Chamber_PermitState Chamber_PermitLostState udiPublishSeq OutputMapping HMI_State Chamber_State GVL_Task TestAndSet bCH1AxisStateLock' },
  { title: '整机 0..16 数组 IO 映射与防越界（Input/OutputMapping）', to: '/plc?section=plc-interlock-handoff&module=io-mapping', group: 'PLC', keywords: 'InputMapping OutputMapping IO_List Chamber_Input Chamber_Output 通道0 防越界 ACT_MapPhysicalOutputs _bDoChannelConflict 重复通道 旧输出清零 POU2ms_Logic' },
  { title: '工艺腔室手自动互锁与命令交接', to: '/plc?section=plc-interlock-handoff', group: 'PLC', keywords: 'E_ChamberMode 原位二次确认 Reset 40项许可 bManualLicensing TestAndSet 跨任务交接 FB_Chamber' },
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
