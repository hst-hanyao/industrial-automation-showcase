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
  { id: 'control-pump', label: '泵与通信功能块', shortLabel: '泵与通信', description: '工艺泵、Modbus 网关、定量加液泵与 TCP 透传' },
  { id: 'equipment-aux', label: '辅助工位', shortLabel: '辅助工位', description: '预留模块与内部调用，尚未接入 LogicTask' },
  { id: 'equipment-chamber', label: '工艺腔室模块', shortLabel: '工艺腔室', description: '命令采样、参数持久化、模式仲裁、手动控制与配方接收' },
  { id: 'tasks-unit', label: '任务与 Unit 层', shortLabel: '任务/Unit', description: '1 ms / 2 ms 周期任务、任务配置与状态映射' },
  { id: 'duts-gvls', label: '数据类型与 GVL', shortLabel: 'DUT/GVL', description: '命令/状态结构体、枚举与跨任务/HMI 全局变量' },
]

const SUMMARIES = {
  // Control - Axes
  FB_AxisPanasonic: '松下伺服轴 Control 功能块：CiA402 PDO 拼接、双 MC_MoveVelocity 乒乓变速与 6098h 内部回参',
  FB_AxisYaskawa: '安川 DD 旋转轴 Control 功能块：NC 独占 PDO、最短路径模数定位与独立 CoE 设零入口',
  FB_YaskawaHomeCoE: '安川 DD 单圈绝对值设零功能块：607Ch 清除/写入/回读校验、2700h 应用与 1010:01h EEPROM 保存',
  FB_MagPump: 'ComTask 工艺泵驱动，硬线启停、复位脉冲与按需写转速或流量',
  FB_ModbusChannel: '单路 Modbus 请求受理、传输与重试',
  FB_ModbusTcpRtuConverter: '八路 Modbus TCP 转 RTU 通道',
  FB_DosingPump: '定量加液泵 OEM 单帧事务、应答解析与同序号重发',
  FB_DosingChannel: '锁内接收命令，忙时只受理停止，持续推进通信',
  F_BuildDose: '按满行程和余量生成吸排组合指令字符串',
  FB_TcpPassthroughClient: 'TCP 连接、发前排空、发送与接收状态机',
  FB_Chamber: '命令采样、参数保存、位置判断、报警、模式仲裁与两路状态发布',
  FB_Chamber_Manual: '手动三轴预设位与运动请求，工艺泵启停、复位和给定',
  FB_Chamber_Alarm: 'A 至 D 四级实时检测、锁存、单腔复位与汇总',
  FB_Chamber_Auto: '第 0 步接收半自动或 Online 配方，后续工艺尚未实现',
  FB_AuxStation: '辅助工位调用骨架，尚未进入主循环',
  FB_AuxStation_Alarm: '辅助工位报警接口预留',
  FB_AuxStation_Manual: '辅助工位手动接口预留',
  FB_AuxStation_Auto: '辅助工位自动接口预留',
  POU1ms_Motion: '1 ms 拆包三轴请求、调用伺服实例并成组发布反馈',
  POU1ms_Com: '1 ms 运行工艺泵、八路 Modbus 转换器和三路定量泵通信',
  POU2ms_Logic: '2 ms 映射输入、读取两组快照、调用 fbCH1、映射输出并发布状态',
  InputMapping: '按通道表读取三路 DI，标定流量、压力、温度和转速',
  OutputMapping: '清空 DO/AO 数组后映射工艺泵运行和复位输出',
  StatePublish: '以非零递增的首尾序号包围 CH1 状态，发布到 GVL_HMI.State',
  ModuleInvocation: '模块调用预留，目前由 LogicTask 直接调用 fbCH1',
  Scheduler: '整机调度预留空程序',
  ComTask: '通信任务配置 · 1 ms · 优先级 2',
  LogicTask: '逻辑任务配置 · 2 ms · 优先级 10',
  MotionTask: '运动任务配置 · 1 ms · 优先级 20',
  GVL_HMI: '命令、轴参数、报警参数、半自动配方与状态整包',
  GVL_Task: '三轴和泵的跨任务执行区、反馈与快照锁',
  GVL_IO: '整机 I/O、CH1 逻辑输入输出和 NC 轴引用',
  AxisCommand: '运动任务消费的一次性请求与运动参数',
  AxisState: '轴状态、回参、位置、速度与诊断反馈',
  ManualAxisCommand: '通用手动轴命令定义',
  COM_Command: '通信命令定义',
  PumpCommand: '工艺泵启停、复位、转速与流量请求',
  PumpState: '工艺泵硬线与通信反馈',
  ST_DosingChannel: '定量泵报文、连接使能与受理握手',
  DosingPumpState: '定量泵通信状态、应答和错误码',
  ST_ModbusChannel: '单路 Modbus 请求和传输结果',
  IO_List: '物理 I/O 数组、通道表和模拟量标定',
  HMI_State: '首尾序号与 CH1 状态整包',
  E_ChamberMode: 'Unknown、Manual、SemiAuto、Online 四种模式值',
  Chamber_Command: '手动三轴与泵、模式申请、半自动启停和报警复位',
  Chamber_Recipe: '本次配方中的工艺报警阈值',
  Chamber_SchedulerInput: '调度请求、进出片信号与待接收配方',
  Chamber_SchedulerOutput: '模式、配方确认、故障及进出片反馈',
  Chamber_State: '腔室模式、三轴位置、设备反馈、报警和自动状态',
  Chamber_AlarmState: 'A 至 D 各 64 个实时位与记录位',
  Chamber_AxisPosition: '三轴预设位置的停稳与到位标志',
  Chamber_AxisSetting: '轴参数编辑、回读及保存结果',
  Chamber_AlarmSetting: '报警参数编辑、默认值、生效值与保存结果',
  Chamber_Input: '逻辑输入与标定后的模拟量',
  Chamber_Output: '工艺泵运行使能和复位输出',
  Chamber_AlarmParam: '工艺阈值与固定压力硬限',
  Chamber_ProcessAlarmParam: '流量、温度和压力的工艺报警阈值',
  Chamber_AxisParam: '升降、倾斜与旋转轴参数集合',
  AuxStation_Command: '辅助工位命令定义',
  AuxStation_Input: '辅助工位输入定义',
  AuxStation_Output: '辅助工位输出定义',
  Chamber_LiftParam: '升降轴预设位置与手动参数',
  Chamber_ManualLiftCommand: '升降轴手动操作与预设位请求',
  Chamber_TiltParam: '倾斜轴预设位置与手动参数',
  Chamber_ManualTiltCommand: '倾斜轴手动操作与预设位请求',
  Chamber_SpinParam: '旋转轴预设位置与手动参数',
  Chamber_ManualSpinCommand: '旋转轴手动操作与预设位请求',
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
    if (baseName === 'F_BuildDose' || baseName === 'FB_DosingPump' || baseName === 'FB_DosingChannel' || baseName === 'FB_TcpPassthroughClient') {
      return { group: 'control-pump', shard: 'dosing' }
    }
    if (baseName === 'FB_MagPump' || baseName === 'FB_ModbusChannel' || baseName === 'FB_ModbusTcpRtuConverter') {
      return { group: 'control-pump', shard: 'modbus' }
    }
  }
  if (relPosix.startsWith('POUs/Equipment/AuxStation/')) {
    return { group: 'equipment-aux', shard: 'system' }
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

async function main() {
  const project = await fs.readFile(path.join(sourceRoot, 'PlcDemo.plcproj'), 'utf8')
  const targetAbs = Array.from(project.matchAll(/<Compile Include="([^"]+)"/g), ([, relative]) =>
    path.resolve(sourceRoot, relative.replaceAll('\\\\', '/')),
  ).sort((a, b) => a.localeCompare(b, 'en'))
  if (!targetAbs.length || targetAbs.some(file =>
    !file.startsWith(sourceRoot + path.sep) || !ALLOWED_EXTS.has(path.extname(file))
  )) throw new Error('Invalid PlcDemo compile list')

  const manifestFiles = []
  const shards = {
    axes: {},
    dosing: {},
    'modbus': {},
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
      capturedAt: '2026-12-25',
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
