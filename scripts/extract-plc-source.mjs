import { Buffer } from 'node:buffer'
import console from 'node:console'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'

const repoRoot = fileURLToPath(new URL('../', import.meta.url))
const sourceRoot = path.join(repoRoot, 'plc-source', 'PlcDemo')
const outputDir = path.join(repoRoot, 'src', 'data', 'plc-source')

const ALLOWED_EXTS = new Set(['.TcPOU', '.TcDUT', '.TcGVL', '.TcTTO'])

const GROUPS = [
  { id: 'control-axis', label: '轴控功能块', shortLabel: '轴控', description: '松下伺服、安川 DD 旋转轴与 CoE 单圈设零' },
  { id: 'control-pump', label: '泵与通信功能块', shortLabel: '泵与通信', description: '磁悬浮循环泵混合控制、Modbus 网关、精密加液泵与 TCP 透传' },
  { id: 'control-valve', label: '阀门功能块', shortLabel: '阀门', description: '单/双线圈与反馈组合的四类气动阀控制块' },
  { id: 'equipment-chamber', label: '工艺腔室模块', shortLabel: '工艺腔室', description: '腔室模式、逐动作互锁、原位二次确认、手动转发与许可丢失记录' },
  { id: 'tasks-unit', label: '任务与 Unit 层', shortLabel: '任务/Unit', description: '1 ms / 2 ms 周期任务、任务配置与状态映射' },
  { id: 'duts-gvls', label: '数据类型与 GVL', shortLabel: 'DUT/GVL', description: '命令/状态结构体、枚举与跨任务/HMI 全局变量' },
]

const SUMMARIES = {
  // Control - Axes
  FB_AxisPanasonic: '松下伺服轴 Control 功能块：CiA402 PDO 拼接、双 MC_MoveVelocity 乒乓变速与 6098h 内部回参',
  FB_AxisYaskawa: '安川 DD 旋转轴 Control 功能块：NC 独占 PDO、最短路径模数定位与独立 CoE 设零入口',
  FB_YaskawaHomeCoE: '安川 DD 单圈绝对值设零功能块：607Ch 清除/写入/回读校验、2700h 应用与 1010:01h EEPROM 保存',
  // Control - Pumps & Comms
  FB_MagPump: '磁悬浮循环泵 Control 功能块：硬线启停/1s 复位脉冲与 RS485 转速/流量按需读写双路径',
  FB_ModbusChannel: '单路物理串口 Modbus TCP 单笔队列：锁内复核 SetStart、首发 + 2 次重试与 TF6250 原始错误透传',
  FB_ModbusTcpRtuConverter: '1 转 8 路 Modbus TCP 转 RTU 非存储型转换器封装：8 路串口独立收发、空闲不轮询',
  FB_DosingPump: '精密定量加液泵 Control 功能块：示例帧协议校验、多行程拆分定量加液与许可撤销 ABORT 中止',
  FB_DosingChannel: '定量加液泵单路 Com 交接封装：示例量筒标定（1000 µL / 10000 步）与 Busy 生命周期同步',
  FB_TcpPassthroughClient: '通用非阻塞 TCP 透传客户端：长连接保活、退避重连、发送前排空残留字节与递增接收序号',
  // Control - Valves
  FB_ValveSingleNoFeedback: '单线圈无反馈气动阀 Control 功能块：命令/执行许可隔离与单线圈保持输出',
  FB_ValveSingleOpenFeedback: '单线圈单开反馈气动阀 Control 功能块：开启到位检测与许可撤销保护',
  FB_ValveDoubleOpenFeedback: '双线圈单开反馈气动阀 Control 功能块：互斥线圈输出与状态码发布',
  FB_ValveDoubleBothFeedback: '双线圈双反馈气动阀 Control 功能块：双反馈冲突检测优先与两向执行许可独立校验',
  // Equipment - Chamber
  FB_Chamber: '工艺腔室模块顶层实例：仅负责 Online/Offline 模式管理（ACT_ManageMode）与按扫描顺序编排内部功能块',
  FB_Chamber_Interlock: '腔室逐动作命令许可与执行许可：40 项 BOOL 动作许可、4 项执行许可与泵复位互斥条件',
  FB_Chamber_HostCommand: '上位机原始请求采样与原位二次确认：43 路单拍上升沿（含单腔报警复位、Offline 自动启停）',
  FB_Chamber_Manual: '腔室手动命令转发：逐条核对许可并遵循“停止 > 复位 > 启动”硬线互斥优先级',
  FB_Chamber_Alarm: '四层纯报警检测与锁存（Error A/B/C/D 各 64 路实时/锁存数组）+ 单腔报警复位 + 四项执行许可丢失锁存',
  FB_Chamber_ComponentControl: '腔室工艺循环泵组件层：连接硬线反馈、许可、本地命令与独占 Modbus 通道',
  FB_Chamber_Auto: '自动流程示例状态机：Start（10→20→30）/ Stop（800 不被报警打断）/ Error C&D（900，A/B 不触发）与绝对定位交接示例',
  FB_Chamber_StatePublish: '腔室模块级状态发布功能块：汇总模式、四层报警、Auto 步号、三轴稳定快照与 44 项许可，以头尾序号配对写入 Chamber_State',
  // Tasks & Unit
  POU1ms_Motion: 'Motion 1 ms 任务：轴命令拆包、调用 CH1 三轴实例、TestAndSet 成组发布轴反馈快照',
  POU2ms_Logic: 'Logic 2 ms 任务：三轴快照取锁、调用 fbCH1、调试泵与三台定量加液泵手动通道及状态发布',
  POU1ms_Com: 'Com 1 ms 任务：调用 8 路 Modbus 网关与 3 路定量加液泵 TCP 透传通道',
  FB_DosingManual: '定量加液泵 Logic 层手动交接：维持长连接 bEnable、锁竞争不中断 100 ms SetStart 超时计时',
  OutputMapping: '整机输出映射程序：以头尾序号整包发布 GVL_HMI.State，并通过 0..16 数组安全映射 DO/AO（通道 0 不启用）',
  InputMapping: '整机输入映射程序：通过 0..16 数组安全映射 DI/AI（通道 0 不启用防越界，坏点可改通道号）至 stCH1Input',
  ModuleInvocation: '模块调用程序预留骨架',
  Scheduler: '整机调度程序预留骨架',
  ComTask: 'ComTask 周期任务 XML 配置（1 ms，优先级 2）',
  LogicTask: 'LogicTask 周期任务 XML 配置（2 ms，优先级 10）',
  MotionTask: 'MotionTask 周期任务 XML 配置（1 ms，优先级 20）',
  // GVLs
  GVL_HMI: '上位机公开接口全局变量：stCH1Command、aDosingPumpCommand[1..3] 与 State 快照',
  GVL_Task: '跨任务交接全局变量：三轴执行区/许可/快照锁、8 路 Modbus 网关与 3 路定量加液泵通道',
  GVL_IO: '整机 IO_List（0..16）、单腔逻辑映射桥（stCH1Input/stCH1Output）与 NC 轴引用',
  // DUTs
  AxisCommand: '轴控制命令契约结构（11 项一次性请求 + 定位/速度/动态参数）',
  AxisState: '轴实时反馈状态结构（使能/就绪/停稳/回参/错误汇总与位置速度）',
  COM_Command: '通用通讯命令数据结构',
  DosingPumpCommand: '定量加液泵命令结构（持续 bEnable 与初始化/加液/速度读写脉冲）',
  DosingPumpState: '定量加液泵状态结构（连接/初始化/加液进度/交接超时与最近报文）',
  Chamber_Command: '工艺腔室上位机命令结构（三轴、工艺循环泵、原位确认 bReset、单腔报警复位 bAlarmReset 与 Offline 自动启停）',
  Chamber_State: '工艺腔室发布状态结构（前 40 B 兼容 + 三轴快照 + 44 项许可 + 四层报警 + Auto 步号 + 头尾序号）',
  Chamber_AlarmState: '工艺腔室 ABCD 四层 64 路实时/锁存报警数组（ARRAY[0..63] OF BOOL）与汇总结构',
  Chamber_AxisPermitState: '单轴许可发布结构（1 项执行许可 + 11 项逐动作命令许可）',
  Chamber_PumpPermitState: '工艺循环泵许可发布结构（1 项执行许可 + 6 项逐动作命令许可）',
  Chamber_PermitState: '工艺腔室 44 项许可汇总发布结构（原位确认 + 三轴 + 工艺循环泵）',
  Chamber_PermitLostState: '工艺腔室 fbError 四设备执行许可丢失锁存发布结构',
  Chamber_Input: '工艺腔室内部逻辑输入结构（DI/AI 及对应 *Valid 有效标志，源自整机 InputMapping）',
  Chamber_Output: '工艺腔室内部逻辑输出结构（DO/AO 工程量，交整机 OutputMapping 映射到 0..16 数组）',
  E_ChamberMode: '工艺腔室模式枚举（Unknown / Manual / SingleRun / Online）',
  PumpCommand: '磁悬浮循环泵命令结构（硬线启停复位与转速/流量读写脉冲）',
  PumpState: '磁悬浮循环泵状态结构（硬线输出、实际/通信转速、交接超时与错误码）',
  AuxStation_Command: '辅助工位命令结构预留',
  ST_DosingChannel: '定量加液泵跨任务交接结构（bLock、SetStart、Busy、bEnable 与命令快照）',
  IO_List: '整机 0..16 统一 IO 数组、通道号重映射表与模拟量斜率/偏移标定结构（通道 0 不启用）',
  HMI_State: '上位机读取总状态快照结构（头尾序号 + CH1_State + aDosingPumpState[1..3]）',
  ModbusTcpWriteState: 'Modbus TCP 写状态辅助结构',
  ModbusChannelReadResult: 'Modbus 通道读取结果结构',
  ModbusChannelReadTable: 'Modbus 通道读取表结构',
  ModbusChannelWrite: 'Modbus 通道写入结构',
  ST_ModbusChannel: 'Modbus 单路串口交接结构（bLock、SetStart、Busy、Done、读写缓冲与错误码）',
}

function normalizeLines(text) {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const lines = normalized.split('\n')
  while (lines.length > 1 && lines[lines.length - 1] === '') {
    lines.pop()
  }
  return lines
}

function extractCdataBlock(xml, tagName) {
  const re = new RegExp(`<${tagName}>\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>\\s*</${tagName}>`)
  const match = xml.match(re)
  return match ? match[1] : null
}

function extractActions(xml) {
  const actions = []
  const re = /<Action\s+Name="([^"]+)"[^>]*>[\s\S]*?<ST>\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*<\/ST>[\s\S]*?<\/Action>/g
  for (const match of xml.matchAll(re)) {
    actions.push({ name: match[1], st: match[2] })
  }
  return actions
}

function extractPouImplementation(xml) {
  // Remove Action blocks first so we match only the top-level POU Implementation
  const withoutActions = xml.replace(/<Action\b[\s\S]*?<\/Action>/g, '')
  const implMatch = withoutActions.match(/<Implementation>([\s\S]*?)<\/Implementation>/)
  if (!implMatch) return null
  return extractCdataBlock(implMatch[1], 'ST')
}

function classifyFile(relPosix, baseName, ext) {
  if (ext === '.TcTTO') {
    return { group: 'tasks-unit', shard: 'system' }
  }
  if (ext === '.TcDUT' || ext === '.TcGVL') {
    return { group: 'duts-gvls', shard: 'system' }
  }
  if (relPosix.startsWith('POUs/Control/')) {
    if (baseName === 'FB_AxisPanasonic' || baseName === 'FB_AxisYaskawa' || baseName === 'FB_YaskawaHomeCoE') {
      return { group: 'control-axis', shard: 'axes' }
    }
    if (baseName === 'FB_DosingPump' || baseName === 'FB_DosingChannel' || baseName === 'FB_TcpPassthroughClient') {
      return { group: 'control-pump', shard: 'dosing' }
    }
    if (baseName === 'FB_MagPump' || baseName === 'FB_ModbusChannel' || baseName === 'FB_ModbusTcpRtuConverter') {
      return { group: 'control-pump', shard: 'pump-valves' }
    }
    if (baseName.startsWith('FB_Valve')) {
      return { group: 'control-valve', shard: 'pump-valves' }
    }
  }
  if (relPosix.startsWith('POUs/Equipment/Chamber/')) {
    return { group: 'equipment-chamber', shard: 'system' }
  }
  return { group: 'tasks-unit', shard: 'system' }
}

function fallbackSummary(sections) {
  for (const sec of sections) {
    for (const line of sec.lines) {
      const m = line.match(/^\s*\/\/\s*(.+)/)
      if (m && m[1].trim().length > 4) return m[1].trim()
    }
  }
  return 'TwinCAT 3 PLC 工程源文件'
}

async function listFilesRecursive(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true })
  const out = []
  for (const entry of entries) {
    const abs = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...await listFilesRecursive(abs))
    } else {
      out.push(abs)
    }
  }
  return out
}

async function main() {
  const allAbs = await listFilesRecursive(sourceRoot)
  const targetAbs = allAbs
    .filter((file) => ALLOWED_EXTS.has(path.extname(file)))
    .sort((a, b) => a.localeCompare(b, 'en'))

  const manifestFiles = []
  const shards = {
    axes: {},
    dosing: {},
    'pump-valves': {},
    system: {},
  }
  const seenIds = new Set()

  for (const abs of targetAbs) {
    const relPosix = path.relative(sourceRoot, abs).split(path.sep).join('/')
    const ext = path.extname(abs)
    const baseName = path.basename(abs, ext)
    const id = baseName
    if (seenIds.has(id)) {
      throw new Error(`Duplicate PLC source id detected: ${id} (${relPosix})`)
    }
    seenIds.add(id)

    const raw = await fs.readFile(abs, 'utf8')
    const { group, shard } = classifyFile(relPosix, baseName, ext)
    const sections = []
    let language = 'st'

    if (ext === '.TcPOU') {
      const decl = extractCdataBlock(raw, 'Declaration')
      if (decl !== null) {
        sections.push({
          id: 'declaration',
          label: '声明区 (VAR)',
          language: 'st',
          startLine: 1,
          lines: normalizeLines(decl),
        })
      }
      const impl = extractPouImplementation(raw)
      if (impl !== null) {
        const implLines = normalizeLines(impl)
        sections.push({
          id: 'implementation',
          label: '主程序 (ST)',
          language: 'st',
          startLine: 1,
          lines: implLines.length > 0 && !(implLines.length === 1 && implLines[0] === '')
            ? implLines
            : ['// （预留空实现，尚未编写业务逻辑）'],
        })
      }
      const actions = extractActions(raw)
      for (const action of actions) {
        sections.push({
          id: 'action-' + action.name.toLowerCase(),
          label: action.name,
          language: 'st',
          startLine: 1,
          lines: normalizeLines(action.st),
        })
      }
    } else if (ext === '.TcDUT' || ext === '.TcGVL') {
      const decl = extractCdataBlock(raw, 'Declaration')
      if (decl === null) {
        throw new Error(`Missing Declaration CDATA in ${relPosix}`)
      }
      sections.push({
        id: 'declaration',
        label: ext === '.TcDUT' ? '数据类型定义' : '全局变量定义',
        language: 'st',
        startLine: 1,
        lines: normalizeLines(decl),
      })
    } else if (ext === '.TcTTO') {
      language = 'xml'
      sections.push({
        id: 'task-xml',
        label: '任务周期与优先级配置 (XML)',
        language: 'xml',
        startLine: 1,
        lines: normalizeLines(raw),
      })
    }

    if (sections.length === 0) {
      throw new Error(`No sections extracted from ${relPosix}`)
    }

    const lineCount = sections.reduce((sum, sec) => sum + sec.lines.length, 0)
    const summary = SUMMARIES[id] ?? fallbackSummary(sections)

    manifestFiles.push({
      id,
      name: ext === '.TcTTO' ? `${baseName}${ext}` : baseName,
      path: relPosix,
      ext,
      language,
      group,
      shard,
      summary,
      lineCount,
      sections: sections.map((sec) => ({
        id: sec.id,
        label: sec.label,
        lineCount: sec.lines.length,
      })),
    })

    shards[shard][id] = sections
  }

  const groupOrder = new Map(GROUPS.map((g, i) => [g.id, i]))
  manifestFiles.sort((a, b) => {
    const ga = groupOrder.get(a.group) ?? 99
    const gb = groupOrder.get(b.group) ?? 99
    if (ga !== gb) return ga - gb
    return a.path.localeCompare(b.path, 'en')
  })

  await fs.mkdir(outputDir, { recursive: true })

  const manifest = {
    snapshot: {
      project: 'TwinCAT 3 PLC Architecture Demo / PlcDemo',
      revision: 'sanitized-demo',
      capturedAt: '2026-12-20',
      fileCount: manifestFiles.length,
    },
    groups: GROUPS,
    files: manifestFiles,
  }

  const manifestText = `${JSON.stringify(manifest, null, 2)}\n`
  await fs.writeFile(path.join(outputDir, 'manifest.json'), manifestText, 'utf8')
  console.log(`manifest.json: ${manifestFiles.length} files, ${(Buffer.byteLength(manifestText) / 1024).toFixed(1)} KB`)

  for (const [shardId, payload] of Object.entries(shards)) {
    const text = `${JSON.stringify(payload)}\n`
    const outFile = path.join(outputDir, `shard-${shardId}.json`)
    await fs.writeFile(outFile, text, 'utf8')
    const kb = Buffer.byteLength(text) / 1024
    console.log(`shard-${shardId}.json: ${Object.keys(payload).length} files, ${kb.toFixed(1)} KB`)
    if (kb > 240) {
      throw new Error(`Shard ${shardId} exceeds safe chunk size (${kb.toFixed(1)} KB)`)
    }
  }
}

await main()
