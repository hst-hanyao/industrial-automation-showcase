export interface PlcSourceLink {
  readonly fileId: string
  readonly sectionId?: string
  readonly label: string
}

export interface PlcCallChainStep {
  readonly step: string
  readonly label: string
  readonly detail: string
  readonly fileId?: string
}

export interface PlcDesignHighlight {
  readonly title: string
  readonly detail: string
}

export interface PlcReferenceRow {
  readonly item: string
  readonly spec: string
  readonly behavior: string
}

export interface PlcErrorCode {
  readonly code: string
  readonly meaning: string
}

export interface PlcControlDeviceDoc {
  readonly id: 'panasonic' | 'yaskawa' | 'mag-pump' | 'dosing-pump' | 'valves'
  readonly order: string
  readonly name: string
  readonly shortName: string
  readonly fbNames: readonly string[]
  readonly instances: string
  readonly taskCycle: string
  readonly protocol: string
  readonly tagline: string
  readonly summary: string
  readonly callChain: readonly PlcCallChainStep[]
  readonly highlights: readonly PlcDesignHighlight[]
  readonly referenceTitle: string
  readonly referenceRows: readonly PlcReferenceRow[]
  readonly errorCodes: readonly PlcErrorCode[]
  readonly sourceLinks: readonly PlcSourceLink[]
}

export interface PlcChamberModeRow {
  readonly mode: string
  readonly offline: string
  readonly online: string
  readonly manualLicensing: string
  readonly manualCmd: string
  readonly homeReset: string
  readonly singleStart: string
  readonly stopEntry: string
}

export interface PlcModuleBoundary {
  readonly label: string
  readonly detail: string
}

export interface PlcModuleLayerDoc {
  readonly id: 'command' | 'alarm' | 'manual' | 'interlock' | 'auto' | 'state-publish' | 'io-mapping'
  readonly order: string
  readonly name: string
  readonly shortName: string
  readonly fbNames: readonly string[]
  readonly instances: string
  readonly taskCycle: string
  readonly scope: string
  readonly tagline: string
  readonly summary: string
  readonly callChain: readonly PlcCallChainStep[]
  readonly highlights: readonly PlcDesignHighlight[]
  readonly referenceTitle: string
  readonly referenceRows: readonly PlcReferenceRow[]
  readonly boundaries: readonly PlcModuleBoundary[]
  readonly sourceLinks: readonly PlcSourceLink[]
}

export const plcControlDevices: readonly PlcControlDeviceDoc[] = [
  {
    id: 'panasonic',
    order: '01',
    name: '松下伺服轴（Lift / Tilt）',
    shortName: '松下伺服轴',
    fbNames: ['FB_AxisPanasonic'],
    instances: 'fbCH1LiftAxis / fbCH1TiltAxis',
    taskCycle: 'MotionTask · 1 ms',
    protocol: 'EtherCAT · CiA402 PDO + 6098h CoE 回参',
    tagline: '控制字/模式 PDO 拼接、双速度实例乒乓与驱动器内部回参交接',
    summary: '面向升降轴与倾斜轴的统一伺服控制功能块。普通运行由块内拼接 NC 控制字低/高字节并输出 6040h/6060h；显式触发 bHome 时按 SDO 核对 6098h 并切入模式 6 执行回参，完成后恢复 CSP（模式 8）。',
    callChain: [
      { step: '01', label: 'FB_Chamber_HostCommand', detail: '采样上位机 11 项轴脉冲并取上升沿，单拍消费后清零。', fileId: 'FB_Chamber_HostCommand' },
      { step: '02', label: 'FB_Chamber_Manual', detail: '逐条核对 fbInterlock 对应动作许可后写入 GVL_Task。', fileId: 'FB_Chamber_Manual' },
      { step: '03', label: 'POU1ms_Motion', detail: '拆包请求、传入 bExecutePermit 与 bHomePermit，每扫调用实例。', fileId: 'POU1ms_Motion' },
      { step: '04', label: 'FB_AxisPanasonic', detail: '无条件调用 MC2 与 SDO 块，维护 CiA402 控制字与回参状态机。', fileId: 'FB_AxisPanasonic' },
      { step: '05', label: 'ACT_PublishAxisState', detail: '在 bCH1AxisStateLock 保护下成组发布三轴状态快照。', fileId: 'POU1ms_Motion' },
    ],
    highlights: [
      { title: '两类许可分层豁免', detail: 'bCommandPermit 拦新主动动作与 Halt；bExecutePermit 撤销当拍清使能、关在途运动并直接拉低 Controlword.3，但豁免 bDisable / bStop / bReset。' },
      { title: '双 MC_MoveVelocity 乒乓变速', detail: 'fbVelocity1 与 fbVelocity2 均配置 MC_BlendingPrevious 交替接管，支持速度符号正反转切换与到速释放后的再次变速。' },
      { title: 'CiA402 回参安全交接', detail: '回参前先核查 6098h（默认方式 35），切换模式 6 脉冲启动；等待 6041.10/12 置位后去使能、复位 NC 并恢复模式 8，异常处理受 5 s 退出超时保护。' },
      { title: '软请求冲突不污染故障位', detail: '同扫多条普通命令只丢弃本次请求，不锁存软请求错误码；bError 仅反映实际 MC/NC/驱动器/回参故障。' },
    ],
    referenceTitle: '核心过程数据与关键接口',
    referenceRows: [
      { item: 'DriveStatusword / DriveModeDisplay', spec: 'AT %I* · 6041h / 6061h', behavior: '校验 Operation Enabled 与普通运行模式就绪' },
      { item: 'Controlword / ModesOfOperation', spec: 'AT %Q* · 6040h / 6060h', behavior: '普通运行时拼接 nCtrl1/nCtrl2，回参时由 ACT_Home 接管' },
      { item: 'siNormalDriveMode / siHomeMethod', spec: 'SINT · 默认 8 / 35', behavior: '常规 CSP 模式 8；SDO 读写 6098h 单笔超时 200 ms' },
      { item: 'bHomePermit / bExecutePermit', spec: 'BOOL · 默认 FALSE / TRUE', behavior: '当前调试用 bHome OR bHomeBusy 维持回参许可，阻止普通使能' },
    ],
    errorCodes: [
      { code: '80010004', meaning: '轴处于故障状态，需先复位' },
      { code: '8001000B', meaning: '驱动器故障（NC 无具体码）' },
      { code: '80010010', meaning: '驱动器回参总超时（30 s）' },
      { code: '80010011', meaning: '6098h SDO 回读长度异常' },
      { code: '80010012', meaning: '回参期间状态字/模式异常' },
      { code: '80010013', meaning: 'EtherCAT/NC 过程数据无效' },
      { code: '80010014', meaning: '回参异常退出交接超时' },
    ],
    sourceLinks: [
      { fileId: 'FB_AxisPanasonic', sectionId: 'declaration', label: '声明与引脚' },
      { fileId: 'FB_AxisPanasonic', sectionId: 'action-act_home', label: 'ACT_Home 回参' },
      { fileId: 'FB_AxisPanasonic', sectionId: 'action-act_updatedrivepdo', label: 'ACT_UpdateDrivePdo' },
      { fileId: 'POU1ms_Motion', sectionId: 'implementation', label: 'Motion 调用链' },
    ],
  },
  {
    id: 'yaskawa',
    order: '02',
    name: '安川 DD 旋转轴（Spin）',
    shortName: '安川 DD 轴',
    fbNames: ['FB_AxisYaskawa', 'FB_YaskawaHomeCoE'],
    instances: 'fbCH1SpinAxis',
    taskCycle: 'MotionTask · 1 ms',
    protocol: 'EtherCAT · NC 独占 PDO + 独立 CoE 设零邮箱',
    tagline: '单圈 0~360° 模数对位、最短路径选择与 607Ch/1010:01h 单圈设零',
    summary: '面向 CH1 旋转轴的控制功能块。普通运行完全由 NC 管理驱动器控制字和模式，不复制松下 PDO 拼接；仅在维修显式触发 bHome 时调用 FB_YaskawaHomeCoE，通过邮箱读取 6064h 计算单圈补数并写入 607Ch、经 2700h 生效与回读核验后执行 1010:01h 固化。',
    callChain: [
      { step: '01', label: 'GVL_HMI.stCH1Command', detail: '写入目标角度 lrModuloPosition 与方向 nModuloDirection（1~4）。', fileId: 'GVL_HMI' },
      { step: '02', label: 'FB_Chamber_Manual', detail: '核对旋转轴逐动作许可后写入 GVL_Task.stCH1SpinAxisExecute。', fileId: 'FB_Chamber_Manual' },
      { step: '03', label: 'POU1ms_Motion', detail: '将 INT 方向映射为 MC_Direction，传入 diRotaryEncoderRange。', fileId: 'POU1ms_Motion' },
      { step: '04', label: 'FB_AxisYaskawa', detail: '共用唯一的 MC_Power 与 MC_Reset，编排定位/速度/暂停/停止。', fileId: 'FB_AxisYaskawa' },
      { step: '05', label: 'FB_YaskawaHomeCoE', detail: '仅 bHome 时激活：清旧偏移 → 读 6064h → 写 607Ch → 核验 → 固化。', fileId: 'FB_YaskawaHomeCoE' },
    ],
    highlights: [
      { title: '与松下保持同一套上层契约', detail: '11 项命令引脚、动态参数与 AxisState 结构与松下轴完全一致，降低上层 Manual / Auto 与 Motion 任务拆包复杂度。' },
      { title: '模数方向四分支显式映射', detail: 'nModuloDirection 支持 1=正向（默认）、2=最短路径、3=反向、4=当前方向，速度单位按旋转轴 NC 角度配置换算（RPM × 6 = °/s）。' },
      { title: '写入前回读 6041h 与 607Ch 核验', detail: '每笔 CoE 写入前强制核查 (6041h AND 004Fh) = 0040h（去使能状态）；激活后回读 607Ch 与目标补数一致才允许写 1010:01h（"save"）。' },
      { title: '统一设零错误汇总边界', detail: 'uHomeErrorID 仅在 cMotionStepHome 阶段汇总，保留首个错误；单笔 SDO 超时默认 3 s 以覆盖 EEPROM 固化耗时。' },
    ],
    referenceTitle: 'CoE 对象与坐标操作速查',
    referenceRows: [
      { item: '6041h / 6064h', spec: '状态字 / 实际位置 (DINT)', behavior: '写入前确认禁止接通状态；清旧偏移后采样未叠加位置' },
      { item: '607Ch / 2700h', spec: '原点偏移 / 参数激活', behavior: '写入单圈补数后写 1 激活，轮询 2700h 自清并回读 607Ch' },
      { item: '1010:01h / 60F2h', spec: '保存签名 / 可选定位选项', behavior: '回读一致后写 16#65766173；60F2h 默认不写（bWritePositionOption=FALSE）' },
      { item: 'diRotaryEncoderRange', spec: 'DINT · 默认 1048576', behavior: '每机械圈对应的 6064h 计数，设零前须按实际驱动器单位核定' },
    ],
    errorCodes: [
      { code: '80010010', meaning: 'CoE 设零总超时（30 s）' },
      { code: '80010012', meaning: '驱动器报错或意外使能' },
      { code: '80010014', meaning: '设零异常退出保护超时' },
      { code: '80010015', meaning: '单圈计数或超时配置非法' },
      { code: '80010016', meaning: 'MC_ReadDriveAddress 失败' },
      { code: '80010017', meaning: '607Ch 回读不一致，禁止固化' },
    ],
    sourceLinks: [
      { fileId: 'FB_AxisYaskawa', sectionId: 'declaration', label: '声明与引脚' },
      { fileId: 'FB_AxisYaskawa', sectionId: 'action-act_executemotion', label: 'ACT_ExecuteMotion' },
      { fileId: 'FB_YaskawaHomeCoE', sectionId: 'declaration', label: '设零状态与常量' },
      { fileId: 'FB_YaskawaHomeCoE', sectionId: 'action-act_transfer', label: 'ACT_Transfer SDO' },
    ],
  },
  {
    id: 'mag-pump',
    order: '03',
    name: '磁悬浮循环泵',
    shortName: '磁悬浮泵',
    fbNames: ['FB_MagPump', 'FB_ModbusChannel', 'FB_ModbusTcpRtuConverter'],
    instances: 'fbProcessPump / aPumpDebug[2..4] · fbConverter',
    taskCycle: 'LogicTask 2 ms + ComTask 1 ms',
    protocol: '硬线 DO/DI + 1 转 8 Modbus TCP/RTU 网关（192.0.2.11:15001~15008 示例）',
    tagline: '硬线启停与按需串口读写双路径分离，锁内撤回未受理写请求',
    summary: '启停与 1 s 复位脉冲直接走硬线 DO，独立于 RS485 忙闲；设转速、设流量百分比、读转速走 1 转 8 非存储型 Modbus 网关，空闲时不轮询。每路物理串口独占一个 ST_ModbusChannel 与 FB_ModbusChannel 单笔队列。',
    callChain: [
      { step: '01', label: 'FB_Chamber_Manual', detail: '硬线命令按“停止 > 复位 > 启动”互斥转发，停止同扫不转串口请求。', fileId: 'FB_Chamber_Manual' },
      { step: '02', label: 'FB_Chamber_ComponentControl', detail: '连接硬线常闭故障输入、两类许可与独占通道 aModbusGateway1[1]。', fileId: 'FB_Chamber_ComponentControl' },
      { step: '03', label: 'FB_MagPump', detail: '立即处理硬线 DO；锁存 Modbus 参数，取锁后填 stComm 并置 SetStart。', fileId: 'FB_MagPump' },
      { step: '04', label: 'FB_ModbusChannel', detail: 'Com 锁内复核 SetStart，置 Busy 后在锁外调用 TF6250，最多重试 2 次。', fileId: 'FB_ModbusChannel' },
      { step: '05', label: 'ACT_DriveConverter', detail: '收尾读取高字在前的 32 位转速并独立输出通信诊断 uCommErrorID。', fileId: 'FB_MagPump' },
    ],
    highlights: [
      { title: '硬线故障断线安全型', detail: 'bFaultInputNC 为常闭输入（TRUE 正常，FALSE 故障或断线），未接线或断开当拍拉低 bRunEnableOut 并报 16#E1100010，不阻塞串口诊断。' },
      { title: '100 ms 交接超时与锁内撤回', detail: '取锁与等待 Com 受理共用 100 ms。停止或撤许可时，Logic 在锁内撤回尚未被 Com 取走的写请求；已受理事务继续收尾。' },
      { title: '8 路串口互不阻塞', detail: 'FB_ModbusTcpRtuConverter 为 8 个物理串口各实例化独立 FB_ModbusChannel，单次底层超时 1 s，8001/8002/8003 直接结束，通信错与 8004 最多再试 2 次。' },
      { title: '流量百分比放大与边界防护', detail: '0.0~100.0% 范围检查（含 NaN 防护），合法值乘 10 后按占位寄存器常量、高字在前写入两个保持寄存器。' },
    ],
    referenceTitle: 'Modbus 寄存器与硬线信号映射（脱敏占位示例，高字在前）',
    referenceRows: [
      { item: '设定转速 (bSetSpeed)', spec: 'FC16 · cRegSetSpeed（16#0100 示例）', behavior: '如 500 RPM 写入 0000 01F4，仅设参数不拉高启动 DO' },
      { item: '设定流量 (bSetFlow)', spec: 'FC16 · cRegSetFlow（16#0102 示例）', behavior: '0~100% 放大 10 倍，如 12.5% 写入 125（0000 007D）' },
      { item: '读取转速 (bReadSpeedTest)', spec: 'FC04 · cRegReadSpeed（16#0200 示例）', behavior: '成功后合并高/低字更新 udiCommRpm，读失败保留旧值' },
      { item: '硬线启停 / 复位', spec: 'bRunEnableOut / bResetOut', behavior: '电平保持运行使能；复位输出 1 s 高电平脉冲并清通信错误' },
    ],
    errorCodes: [
      { code: 'E1100002', meaning: '目标流量百分比越界' },
      { code: 'E1100005', meaning: '写失败（无底层细节码）' },
      { code: 'E1100007', meaning: '读失败（无底层细节码）' },
      { code: 'E1100008', meaning: '等待 Com 受理 SetStart 超时' },
      { code: 'E1100010', meaning: '常闭硬线故障或断线' },
      { code: 'E1000001', meaning: 'Modbus 通道参数非法' },
      { code: 'E1000002', meaning: '返回字节长度与请求不符' },
      { code: '8001~8004', meaning: 'TF6250 功能/地址/数量/服务错' },
    ],
    sourceLinks: [
      { fileId: 'FB_MagPump', sectionId: 'action-act_driveconverter', label: 'ACT_DriveConverter' },
      { fileId: 'FB_MagPump', sectionId: 'action-act_setcommdata', label: 'ACT_SetCommData' },
      { fileId: 'FB_ModbusChannel', sectionId: 'implementation', label: 'FB_ModbusChannel' },
      { fileId: 'FB_ModbusTcpRtuConverter', sectionId: 'declaration', label: '8 路网关封装' },
    ],
  },
  {
    id: 'dosing-pump',
    order: '04',
    name: '精密定量加液泵',
    shortName: '精密加液泵',
    fbNames: ['FB_DosingPump', 'FB_DosingChannel', 'FB_TcpPassthroughClient'],
    instances: 'aDosingManual[1..3] · aDosingChannel[1..3] · fbDosingPump1..3',
    taskCycle: 'LogicTask 2 ms + ComTask 1 ms',
    protocol: 'TCP 透传自定义帧协议（192.0.2.12:15001~15003，示例节点 01h~03h）',
    tagline: '帧序号/REP 去重校验、多行程定量拆分与许可撤销 ABORT 中止',
    summary: '三台加液泵纯走 TCP 透传无硬线启停。底层 FB_TcpPassthroughClient 管理长连接保活、排空残留字节与递增接收序号；上层 FB_DosingPump 封装 [STX][Addr][Seq/REP][ASCII][ETX][XOR] 示例帧协议、应答形态校验与多行程拆分加液。',
    callChain: [
      { step: '01', label: 'FB_DosingManual', detail: '维持持续电平 bEnable，单命令过滤并执行 100 ms SetStart 超时监控。', fileId: 'FB_DosingManual' },
      { step: '02', label: 'ST_DosingChannel', detail: 'TestAndSet 互斥交接命令快照、Busy 与 DosingPumpState。', fileId: 'ST_DosingChannel' },
      { step: '03', label: 'FB_DosingChannel', detail: '注入示例通道标定（1000 µL / 10000 步），同步 Busy 至主流程结束。', fileId: 'FB_DosingChannel' },
      { step: '04', label: 'FB_DosingPump', detail: '运行业务状态机与协议事务引擎：预查 STAT/POS? → 动作帧 → 200 ms 轮询 STAT。', fileId: 'FB_DosingPump' },
      { step: '05', label: 'FB_TcpPassthroughClient', detail: '非阻塞 Socket 收发、发送前排空残留、异常退避 3 s 重连。', fileId: 'FB_TcpPassthroughClient' },
    ],
    highlights: [
      { title: '流式拼帧与应答形态防错配', detail: '按 udiRxSeq 增量接收，丢弃迟到帧后保留同分片后续字节继续扫描；对 POS?/VEL?（非空纯数字）及 STAT/移动指令（空正文）严格校验形态。' },
      { title: '重发 REP 去重与原泵错保留', detail: '单帧应答超时 500 ms 最多重发 2 次并置 REP 位防重复执行；重发耗尽且收尾完成后主动重建连接。泵错与 ABORT 中止重叠时保留首错。' },
      { title: '超满行程自动多轮拆分', detail: '示例通道按 1000 µL / 10000 步（10000 步/mL）换算，如 1200 µL（12000 步）自动拆为 10000 + 2000 步两轮，仅在每轮确认空闲后累加已完成量。' },
      { title: '写速预查与中止语义清晰', detail: '写速前先查 STAT 确认空闲，预查期间若命令许可撤销则锁存并报 16#E2200018。断线、ABORT 中止或撤许可后不自动初始化、不自动补液。' },
    ],
    referenceTitle: '脱敏示例协议指令与标定（1000 µL / 10000 步）',
    referenceRows: [
      { item: '初始化 (bInit)', spec: 'STAT → INIT:<力> → STAT 轮询', behavior: '可选前置 DEAD:<n>、后置 BKL:<n>，完成后置 bInitialized 与 bReady' },
      { item: '定量加液 (bDispense)', spec: 'STAT → POS? → RUN:V=<速>,S=<步>[,D=<延时>] → STAT', behavior: '超满行程自动拆分多轮，0 速度取默认值 1000 步/秒' },
      { item: '读/写速度', spec: 'VEL? / STAT → VEL=<速>', behavior: '写速后清 bVelocityValid 需重新读取确认' },
      { item: '中止 / 切阀 / 绝对定位', spec: 'ABORT / VALVE:IN / VALVE:OUT / MOVE:V=<速>,P=<步>', behavior: 'ABORT 中止清初始化与位置有效位，下次加液前必须重新初始化' },
    ],
    errorCodes: [
      { code: 'E2100001~04', meaning: 'TCP 参数/长度/未连接/排空溢出' },
      { code: 'E2200001~05', meaning: '未连接/重试耗尽/地址/长度/排空' },
      { code: 'E2200010~13', meaning: '标定/越界/未初始化/零位无效' },
      { code: 'E2200014~17', meaning: '动作超时/撤许可/泵忙/速度越界' },
      { code: 'E2200018', meaning: '写速预查期间命令许可撤销' },
      { code: 'E2200101~0F', meaning: '泵本体应答低四位错误码' },
    ],
    sourceLinks: [
      { fileId: 'FB_DosingPump', sectionId: 'action-act_mainstatemachine', label: 'ACT_MainStateMachine' },
      { fileId: 'FB_DosingPump', sectionId: 'action-act_protocoltransaction', label: 'ACT_ProtocolTransaction' },
      { fileId: 'FB_DosingPump', sectionId: 'action-act_tryparseresponse', label: 'ACT_TryParseResponse' },
      { fileId: 'FB_DosingChannel', sectionId: 'implementation', label: 'FB_DosingChannel 标定' },
      { fileId: 'FB_TcpPassthroughClient', sectionId: 'action-act_statemachine', label: 'TCP 状态机' },
    ],
  },
  {
    id: 'valves',
    order: '05',
    name: '四类气动阀门功能块',
    shortName: '四类阀门',
    fbNames: [
      'FB_ValveSingleNoFeedback',
      'FB_ValveSingleOpenFeedback',
      'FB_ValveDoubleOpenFeedback',
      'FB_ValveDoubleBothFeedback',
    ],
    instances: 'POUs/Control/FB_Valve*（通用库模板）',
    taskCycle: 'LogicTask · 2 ms（按需实例化）',
    protocol: '数字量 DO 线圈 + DI 到位反馈',
    tagline: '覆盖单/双线圈与无/单/双反馈四种现场配置，统一状态码与许可边界',
    summary: '为后续腔室气路扩展准备的四类标准化阀门功能块。全部采用只读上升沿请求输入（不在 FB 内清零），区分命令许可 bCommandPermit 与持续执行许可，确保方向线圈互斥且反馈冲突优先报告。',
    callChain: [
      { step: '01', label: '命令沿采样', detail: 'R_TRIG 采集 bOpenRequest / bCloseRequest 上升沿，双请求同扫报 ErrorID=1。' },
      { step: '02', label: '执行许可持续校验', detail: '通电方向执行许可撤销立即断开对应线圈，恢复后不自动重新通电。' },
      { step: '03', label: '命令许可拦截', detail: 'bCommandPermit 为 FALSE 时仅拒收新请求沿，不断开当前已通电线圈。' },
      { step: '04', label: '状态码与冲突判定', detail: '双反馈同时为 TRUE 时优先报 ErrorID=4 与 byState=90（未知/冲突）。', fileId: 'FB_ValveDoubleBothFeedback' },
    ],
    highlights: [
      { title: '单/双线圈与反馈矩阵齐全', detail: '按硬件配置分别提供单无反馈、单开反馈、双单开反馈、双双反馈四个独立 FB，避免大量无效引脚与配置分支。' },
      { title: '双线圈硬件级软件互斥', detail: '切换方向前显式撤销另一方向线圈，杜绝双电磁阀同时得电冲突。' },
      { title: '统一状态字 byState', detail: '10=工作位、20=初始位、30=开启中、40=关闭中、90=未知或反馈冲突，便于上位机与 Alarm 层一致解析。' },
      { title: '统一诊断 ErrorID 编码', detail: '0 正常、1 请求冲突、2 工作向无执行许可、3 初始向无执行许可、4 双反馈冲突（优先）、5 无命令许可。' },
    ],
    referenceTitle: '四类阀门功能块选型对比',
    referenceRows: [
      { item: 'FB_ValveSingleNoFeedback', spec: '单线圈 · 无反馈', behavior: '适用于吹扫/辅助气阀，输出逻辑状态与许可异常诊断' },
      { item: 'FB_ValveSingleOpenFeedback', spec: '单线圈 · 开位反馈', behavior: '开线圈通电未到位报开启中（30），到位报工作位（10）' },
      { item: 'FB_ValveDoubleOpenFeedback', spec: '双线圈 · 开位反馈', behavior: '双线圈互斥保持，开/关方向各自独立校验执行许可' },
      { item: 'FB_ValveDoubleBothFeedback', spec: '双线圈 · 双反馈', behavior: '双反馈同 TRUE 优先置 ErrorID=4 与 byState=90' },
    ],
    errorCodes: [
      { code: 'ID = 1', meaning: '开/关请求同时为 TRUE' },
      { code: 'ID = 2', meaning: '工作方向无执行许可' },
      { code: 'ID = 3', meaning: '初始方向无执行许可' },
      { code: 'ID = 4', meaning: '双反馈冲突（最高优先）' },
      { code: 'ID = 5', meaning: '无命令许可（拒收新沿）' },
    ],
    sourceLinks: [
      { fileId: 'FB_ValveSingleNoFeedback', sectionId: 'implementation', label: '单线圈无反馈' },
      { fileId: 'FB_ValveSingleOpenFeedback', sectionId: 'implementation', label: '单线圈开反馈' },
      { fileId: 'FB_ValveDoubleOpenFeedback', sectionId: 'implementation', label: '双线圈开反馈' },
      { fileId: 'FB_ValveDoubleBothFeedback', sectionId: 'implementation', label: '双线圈双反馈' },
    ],
  },
]

export const plcChamberModes: readonly PlcChamberModeRow[] = [
  {
    mode: 'Unknown（状态未确认）',
    offline: 'FALSE',
    online: 'FALSE',
    manualLicensing: 'FALSE',
    manualCmd: '禁止',
    homeReset: '禁止',
    singleStart: '禁止',
    stopEntry: '内部/整机保护',
  },
  {
    mode: 'Manual（离线空闲）',
    offline: 'TRUE',
    online: 'FALSE',
    manualLicensing: 'TRUE',
    manualCmd: '逐项满足许可时允许',
    homeReset: '实际在原位时允许',
    singleStart: '完成确认后允许一次',
    stopEntry: '本地腔室停止',
  },
  {
    mode: 'SingleRun（离线单次运行）',
    offline: 'TRUE',
    online: 'FALSE',
    manualLicensing: 'FALSE',
    manualCmd: '隔离设备级手动命令',
    homeReset: '禁止',
    singleStart: '禁止重复启动',
    stopEntry: '本地腔室停止',
  },
  {
    mode: 'Online（整机接管）',
    offline: 'FALSE',
    online: 'TRUE',
    manualLicensing: 'FALSE',
    manualCmd: '禁止',
    homeReset: '禁止',
    singleStart: '禁止',
    stopEntry: '整机停止入口',
  },
]

export const plcModuleLayers: readonly PlcModuleLayerDoc[] = [
  {
    id: 'command',
    order: '01',
    name: '命令接收与原位确认（Command）',
    shortName: '命令',
    fbNames: ['FB_Chamber_HostCommand', 'Chamber_Command', 'GVL_HMI'],
    instances: 'fbCH1.fbHostCommand · GVL_HMI.stCH1Command',
    taskCycle: 'LogicTask · 2 ms',
    scope: '三轴（33）+ 泵（6）+ 原位确认（1）+ 报警复位/自动启停（3）',
    tagline: '先快照防异步 ADS 误清零、43 路 R_TRIG 单拍沿采样、Offline 自动启动需原位二次确认',
    summary: '负责把上位机写入的 GVL_HMI.stCH1Command 原始请求转为 PLC 内部单拍脉冲 stPlcCommand。除 40 路手动/原位确认外，新增 _aEdge[41..43] 接收本腔室单个报警复位 bAlarmReset 与 Offline 模式自动启停 bAutoStart/bAutoStop。',
    callChain: [
      { step: '01', label: 'GVL_HMI.stCH1Command', detail: '上位机先填好参数，最后将一次性请求位置 TRUE。', fileId: 'GVL_HMI' },
      { step: '02', label: '_stHostSample 快照', detail: '每扫先整包复制原始命令，避免异步 ADS 写入造成误清零。', fileId: 'FB_Chamber_HostCommand' },
      { step: '03', label: '_aEdge[1..43] 取沿', detail: '43 路 R_TRIG 先采沿；次扫清零 stHostCommand 并重装沿检测。', fileId: 'FB_Chamber_HostCommand' },
      { step: '04', label: 'bManualLicensing / bOffline 过滤', detail: '手动命令限 Manual；bAutoStart 需 Offline+原位+二次确认。', fileId: 'FB_Chamber_HostCommand' },
      { step: '05', label: '_bChangeAttempt 仲裁', detail: '1..39 排除 36（读转速）；有变更尝试立即撤销 bHomeConfirmed。', fileId: 'FB_Chamber_HostCommand' },
    ],
    highlights: [
      { title: '异步 ADS 快照隔离', detail: '入口统一使用 _stHostSample 参与沿检测与清零判断，防止 Logic 扫描中途上位机写入被错误清掉。' },
      { title: '首扫保持、次扫清零重装', detail: '第 1 扫产生 R_TRIG.Q 并保留 stHostCommand 为 TRUE（便于 Scope 抓取）；第 2 扫仍为 TRUE 且 Q=FALSE 时清零并调用 CLK:=FALSE 重装。' },
      { title: '改变状态尝试即刻撤销原位确认', detail: '只要在原始入口采到 1..39（排除 36 号工艺循环泵读转速）任一上升沿，哪怕后续被互锁拒绝未动作，也立即清除 bHomeConfirmed。' },
      { title: '单腔报警复位与 Offline 自动启停', detail: '_aEdge[41] bAlarmReset 不撤销原位确认；_aEdge[42] bAutoStart 受理后即清 bHomeConfirmed 确保一次确认只启动一次。' },
    ],
    referenceTitle: '43 路 _aEdge 上升沿槽位分配与门控规则',
    referenceRows: [
      { item: '_aEdge[1..10] / [37]', spec: 'Chamber_Command.stLiftAxis（11 项）', behavior: '使能/去使能/复位/回参/设坐标/绝对/相对/速度/暂停/停止 + 37 模数定位' },
      { item: '_aEdge[11..20] / [38]', spec: 'Chamber_Command.stTiltAxis（11 项）', behavior: '与升降轴同结构，仅在 Manual 且对应运动请求置位时采样参数' },
      { item: '_aEdge[21..30] / [39]', spec: 'Chamber_Command.stSpinAxis（11 项）', behavior: '含模数目标角与 nModuloDirection（1~4）参数快照' },
      { item: '_aEdge[31..36]', spec: 'Chamber_Command.stPump（6 项）', behavior: '启/停/复位/设速/设流/读转速；36 号读转速为唯一只读例外不撤销原位确认' },
      { item: '_aEdge[40]', spec: 'Chamber_Command.bReset（1 项）', behavior: '腔室原位二次确认；置位与保持统一受 bHomeConfirmPermit 约束' },
      { item: '_aEdge[41..43]', spec: 'bAlarmReset / bAutoStart / bAutoStop', behavior: '41 单腔报警复位；42 需 Offline+原位+确认；43 仅需 Offline' },
    ],
    boundaries: [
      { label: '拒绝不补发', detail: '无手动许可或未满足 Offline/原位条件时仍会采样并清除上位机脉冲，条件恢复后不补发。' },
      { label: '同扫撤销优先', detail: '原位确认 bReset 与任意改变状态请求同扫到达时，优先撤销 bHomeConfirmed。' },
      { label: '双启停入口隔离', detail: 'Online 模式由整机调配经 FB_Chamber 输入引脚控制，Offline 模式走 Chamber_Command。' },
    ],
    sourceLinks: [
      { fileId: 'FB_Chamber_HostCommand', sectionId: 'declaration', label: '声明与 64 槽位' },
      { fileId: 'FB_Chamber_HostCommand', sectionId: 'implementation', label: '43 路沿采样' },
      { fileId: 'Chamber_Command', sectionId: 'declaration', label: 'Chamber_Command 结构' },
      { fileId: 'GVL_HMI', sectionId: 'declaration', label: 'GVL_HMI 入口' },
    ],
  },
  {
    id: 'alarm',
    order: '02',
    name: '四层报警检测与单腔复位（Alarm）',
    shortName: 'Alarm',
    fbNames: ['FB_Chamber_Alarm', 'Chamber_AlarmState'],
    instances: 'fbCH1.fbError · Chamber_State.stAlarm',
    taskCycle: 'LogicTask · 2 ms（前置检测 + 后置许可丢失）',
    scope: 'Error A/B/C/D 各 64 路实时/锁存数组（ARRAY[0..63] OF BOOL）',
    tagline: '纯条件检测不发动作命令，置位优先锁存，单腔复位逐位核查实时数组无报警',
    summary: 'FB_Chamber_Alarm 仅做纯报警检测与锁存：前置主调用在 Interlock 之前检测模拟量软/硬上下限、硬线常闭故障、轴错误与安全回路并置位锁存；后置 ACT_CheckPermitLost 在 Interlock 与 HostCommand 之后更新四项执行许可丢失（映射至 Error D[2..5]）并执行本腔室单个 bAlarmReset。',
    callChain: [
      { step: '01', label: '清空实时层（0..63）', detail: '每扫先清 A/B/C/D 实时数组（保留 D[2..5] 许可丢失位由后置 Action 刷新）。', fileId: 'FB_Chamber_Alarm' },
      { step: '02', label: '纯条件检测（前置）', detail: '仅在 *Valid=TRUE 时检测模拟量超限与硬线信号，防通道 0 未启用误报。', fileId: 'FB_Chamber_Alarm' },
      { step: '03', label: '置位优先锁存 & 汇总', detail: '实时位为 TRUE 即置锁存位并立即汇总 bErrorA..D，本扫 Interlock/Auto 可见。', fileId: 'FB_Chamber_Alarm' },
      { step: '04', label: 'ACT_CheckPermitLost（后置）', detail: '捕获四项执行许可 TRUE→FALSE 下降沿，同步映射至 Error D[2..5]。', fileId: 'FB_Chamber_Alarm' },
      { step: '05', label: '单腔 bAlarmReset', detail: '逐位判断实时数组对应位为 FALSE 后才清除锁存位，非全局复位。', fileId: 'FB_Chamber_Alarm' },
    ],
    highlights: [
      { title: '64 路防越界数组', detail: 'Error A/B/C/D 各自声明 ARRAY[0..63] OF BOOL 实时与锁存数组，预留充裕槽位避免扩展越界。' },
      { title: '仅检测不执行动作', detail: 'Alarm 不直接写设备命令、不修改 Interlock 许可、不控制物理输出；触发停机或异常流程交由 Auto 裁决。' },
      { title: '前置+后置消除一扫延迟', detail: '主调用在 Interlock 前完成检测，ACT_CheckPermitLost 在 HostCommand 后刷新下降沿并受理复位，零环依赖。' },
      { title: '单腔复位且实时优先', detail: 'bAlarmReset 来自 Chamber_Command，仅影响当前腔室，且实时位仍为 TRUE 的报警无法被复位清除。' },
    ],
    referenceTitle: 'ABCD 四层报警示例分配与触发策略',
    referenceRows: [
      { item: 'Error A（0..63）', spec: '软预警 · 不触发 Auto', behavior: '[0] 流量软上下限 / [1] 压力软上下限 / [2] 温度软上下限' },
      { item: 'Error B（0..63）', spec: '一般告警 · 不触发 Auto', behavior: '[0] 流量超工艺带 / [1] 泵通信错误或 SetStart 超时' },
      { item: 'Error C（0..63）', spec: '工艺故障 · 触发 Auto 900', behavior: '[0] 泵硬线故障 / [1..3] 三轴 bError / [4] 压力硬上下限' },
      { item: 'Error D（0..63）', spec: '安全严重 · 触发 Auto 900', behavior: '[0] 急停断开 / [1] 盖板未关 / [2..5] 四项执行许可丢失' },
    ],
    boundaries: [
      { label: '通道 0 不误报', detail: '所有来自 Chamber_Input 的检测均先判断 *Valid，避免未启用通道 0 引发虚假越限报警。' },
      { label: '单腔非全局复位', detail: 'Chamber_Command.bAlarmReset 仅复位当前腔室锁存数组，不会清除其他腔室报警。' },
      { label: '许可丢失首扫不虚报', detail: '_bPrev*Permit 初值为 FALSE，首扫不产生假下降沿；恢复后仍需复位才清记录。' },
    ],
    sourceLinks: [
      { fileId: 'FB_Chamber_Alarm', sectionId: 'declaration', label: '声明与阈值' },
      { fileId: 'FB_Chamber_Alarm', sectionId: 'implementation', label: '四层纯检测' },
      { fileId: 'FB_Chamber_Alarm', sectionId: 'action-act_checkpermitlost', label: 'ACT_CheckPermitLost' },
      { fileId: 'Chamber_AlarmState', sectionId: 'declaration', label: 'Chamber_AlarmState' },
    ],
  },
  {
    id: 'manual',
    order: '03',
    name: '手动命令转发与退出撤回（Manual）',
    shortName: '手动',
    fbNames: ['FB_Chamber_Manual', 'FB_DosingManual', 'FB_Chamber'],
    instances: 'fbCH1.fbManual · aDosingManual[1..3]',
    taskCycle: 'LogicTask · 2 ms',
    scope: '腔室三轴 + 工艺循环泵 + 独立定量加液泵手动交接',
    tagline: '轴命令 Disable > Stop > 普通动作，泵硬线 停止 > 复位 > 启动 互斥，退出 Manual 撤回未消费脉冲',
    summary: '在 FB_Chamber_HostCommand 之后逐条校验 fbPermit 的 40 项手动许可，将获准请求先写参数再置位送入 GVL_Task 或本地 stPumpExecute；独立定量加液泵通过 FB_DosingManual 在通道锁内完成单命令过滤、长连接保持与 100 ms 交接超时监控。',
    callChain: [
      { step: '01', label: 'stPlcCommand 输入', detail: '接收本扫单拍内部脉冲，所有被拒绝的请求也在本扫末尾清零。', fileId: 'FB_Chamber_Manual' },
      { step: '02', label: '逐项核对 fbPermit', detail: '每条请求只读对应的 bManual*Permit，未获许可不写执行区。', fileId: 'FB_Chamber_Interlock' },
      { step: '03', label: '参数先写、脉冲后置', detail: '轴未消费的运动参数禁止被下一笔覆盖；泵仅发串口请求时给 T#100MS。', fileId: 'FB_Chamber_Manual' },
      { step: '04', label: 'FB_Chamber.ACT_ManageMode', detail: '退出 Manual 当拍撤回三轴 8 项普通请求，保留 bStop/bDisable/bHalt。', fileId: 'FB_Chamber' },
      { step: '05', label: 'FB_DosingManual 独立通道', detail: '锁内采样加液泵命令，维持持续 bEnable，bStop 可穿透忙态。', fileId: 'FB_DosingManual' },
    ],
    highlights: [
      { title: '轴命令优先级与参数保护', detail: '按 bDisable > bStop > 其余动作转发；存在待消费定位/速度脉冲时不覆写执行区参数，避免半覆盖导致错误目标。' },
      { title: '工艺循环泵硬线三态互斥', detail: '停止优先且同扫不转发任何串口请求；非停止分支用 IF/ELSIF 严格按“复位优先于启动”仅转一条（1,536 组离线模拟全通过）。' },
      { title: '退出 Manual 安全撤回', detail: 'ACT_ManageMode 检测到交出手动控制权当扫，立即清除三轴 8 项未消费普通脉冲（含 bEnable/bReset/bHome/定位/速度），保留停机请求。' },
      { title: '加液泵长连接与 100 ms 超时', detail: 'FB_DosingManual 保持持续电平 bEnable，仅在通道空闲且单命令时置 SetStart；锁竞争提前返回时按 _bSetStartPending 持续推进 _tonSetStart，bStop 穿透忙态。' },
    ],
    referenceTitle: '手动转发优先级与退出清理对照',
    referenceRows: [
      { item: '腔室三轴转发顺序', spec: 'FB_Chamber_Manual', behavior: 'Disable > Stop >（Halt / Reset / Enable / Home / SetPosition / 四类运动）' },
      { item: '工艺循环泵硬线互斥', spec: 'FB_Chamber_Manual', behavior: '停止 > 复位 > 启动；仅实际下发串口命令时置 tPumpSetStartTimeout := T#100MS' },
      { item: '退出 Manual 撤回项', spec: 'FB_Chamber.ACT_ManageMode', behavior: '清三轴 8 项普通脉冲；保留 bStop / bDisable / bHalt，不覆写轴参数' },
      { item: '加液泵独立手动', spec: 'FB_DosingManual', behavior: '写一次 bEnable:=TRUE 保持连接；忙时普通脉冲当扫消费不排队' },
    ],
    boundaries: [
      { label: '已采样不可撤回', detail: 'Motion 已经从 GVL_Task 拆包取走的命令无法通过清空共享区撤回，保持原轻量交接约定。' },
      { label: '禁止参数覆盖', detail: '未获准来源不得修改正在使用的轴参数、持续使能或另一方待接收请求。' },
      { label: '独立不混用', detail: '定量加液泵 1~3 走独立通道与上位机调试客户端，不受 CH1 的 bManualLicensing 影响。' },
    ],
    sourceLinks: [
      { fileId: 'FB_Chamber_Manual', sectionId: 'declaration', label: 'FB_Chamber_Manual 声明' },
      { fileId: 'FB_Chamber_Manual', sectionId: 'implementation', label: '轴/泵互斥转发' },
      { fileId: 'FB_Chamber', sectionId: 'action-act_managemode', label: 'ACT_ManageMode' },
      { fileId: 'FB_DosingManual', sectionId: 'implementation', label: 'FB_DosingManual' },
      { fileId: 'PumpCommand', sectionId: 'declaration', label: 'PumpCommand' },
      { fileId: 'DosingPumpCommand', sectionId: 'declaration', label: 'DosingPumpCommand' },
    ],
  },
  {
    id: 'interlock',
    order: '04',
    name: '逐动作互锁与许可边界（Interlock）',
    shortName: 'Interlock',
    fbNames: ['FB_Chamber_Interlock', 'FB_Chamber_Alarm'],
    instances: 'fbCH1.fbInterlock · fbCH1.fbError',
    taskCycle: 'LogicTask · 2 ms',
    scope: '40 项逐动作命令许可 + 4 项持续执行许可',
    tagline: '命令许可控制“能不能发”，执行许可控制“能不能继续”，许可只计算不记错',
    summary: 'FB_Chamber_Interlock 每扫无锁存重算 4 项设备执行许可与 40 项按操作员动作命名的手动命令许可；执行许可下降沿锁存由 FB_Chamber_Alarm.ACT_CheckPermitLost 单独记录，两层职责清晰解耦。',
    callChain: [
      { step: '01', label: '汇入反馈与模式', detail: '接收 bManualLicensing、bAtHome、三轴快照、上扫泵状态与硬线常闭输入。', fileId: 'FB_Chamber' },
      { step: '02', label: '计算 4 项执行许可', detail: '独立于 Busy 与反馈锁，输出至 GVL_Task（三轴）与组件层（工艺循环泵）。', fileId: 'FB_Chamber_Interlock' },
      { step: '03', label: '计算 40 项命令许可', detail: '每扫重算三轴各 11 项、工艺循环泵 6 项与腔室原位确认 1 项，不做计数或排队。', fileId: 'FB_Chamber_Interlock' },
      { step: '04', label: 'ACT_CheckPermitLost', detail: 'Alarm 捕获执行许可下降沿并同步映射 Error D[2..5]。', fileId: 'FB_Chamber_Alarm' },
      { step: '05', label: '获准设备复位清记录', detail: '仅在执行许可恢复且同扫无 Stop/Disable 冲突（或单腔报警复位）时清除。', fileId: 'FB_Chamber_Alarm' },
    ],
    highlights: [
      { title: '命令许可与执行许可分离', detail: '命令许可仅在受理新动作时检查，不影响自动流程或已启动动作；执行许可贯穿动作全过程，撤销立即停机/断使能且恢复不续跑。' },
      { title: '按操作员动作逐项命名', detail: '40 项 BOOL 许可一一对应界面动作（如 bManualLiftAxisMoveAbsolutePermit、bManualPumpResetPermit），方便扩展固定工位按钮。' },
      { title: '工艺循环泵禁止带载复位', detail: 'bManualPumpResetPermit 要求手动许可有效且上一扫 bRunEnableOut 与 bResetOut 均为 FALSE；运行中按复位直接拒收。' },
      { title: '记录故障不反锁 Interlock', detail: 'fbError 只作事件记录，不反向封锁许可；腔室原位确认 bReset 不清 fbError，避免混淆“原位确认”与“故障复位”。' },
    ],
    referenceTitle: '40 项命令许可与 4 项执行许可分组条件',
    referenceRows: [
      { item: '轴使能 / 回参 / 设坐标', spec: '每轴 3 项（共 9 项）', behavior: '需 _bIdle 与执行许可；使能要求未使能无错；回参要求去使能停稳；设坐标要求停稳' },
      { item: '轴四类运动 / Halt / 停用 / 复位', spec: '每轴 8 项（共 24 项）', behavior: '四运动需 _bCanMove（就绪/使能/无错）；Halt 需使能或回参忙；Stop/Disable 仅需 Manual' },
      { item: '工艺循环泵硬线与串口', spec: '6 项 BOOL 许可', behavior: '启动查就绪/许可/常闭/无复位；复位查双输出 FALSE；设速设流查空闲与许可；读速仅查空闲' },
      { item: '腔室原位确认', spec: '1 项（bManualHomeConfirmPermit）', behavior: 'bManualLicensing AND bAtHome；原始操作冲突由 HostCommand 同扫撤销' },
      { item: '持续执行许可（4 项）', spec: '三轴 + 工艺循环泵', behavior: '当前无外部互锁接线，三轴暂以 TRUE 占位；泵保留 bPumpExternalPermit 入口' },
    ],
    boundaries: [
      { label: '占位条件提醒', detail: '当前 Lift/Tilt/Spin 外部执行条件为 TRUE 占位，实机联调前须在 Interlock 逐条替换为真实反馈。' },
      { label: '清记录≠轴复位完成', detail: 'fbError 仅表示收到获准复位请求并已清记录，不代表驱动层 MC_Reset.Done 已完成。' },
      { label: '公共许可解耦', detail: 'Control 公共 bCommandPermit 不接入手动模式信号，确保自动流程可正常调用设备。' },
    ],
    sourceLinks: [
      { fileId: 'FB_Chamber_Interlock', sectionId: 'declaration', label: '40+4 项许可声明' },
      { fileId: 'FB_Chamber_Interlock', sectionId: 'implementation', label: '许可计算逻辑' },
      { fileId: 'FB_Chamber_Alarm', sectionId: 'action-act_checkpermitlost', label: 'ACT_CheckPermitLost' },
      { fileId: 'FB_Chamber', sectionId: 'implementation', label: 'FB_Chamber 编排' },
      { fileId: 'AxisState', sectionId: 'declaration', label: 'AxisState 语义' },
    ],
  },
  {
    id: 'auto',
    order: '05',
    name: '自动流程示例与双入口仲裁（Auto）',
    shortName: 'Auto',
    fbNames: ['FB_Chamber_Auto', 'FB_Chamber'],
    instances: 'fbCH1.fbAuto · Chamber_State.nAutoStep',
    taskCycle: 'LogicTask · 2 ms（SingleRun / Online 激活）',
    scope: 'Start（10→20→30）/ Stop（800）/ Error C&D（900）',
    tagline: 'Online 走输入引脚、Offline 走命令结构（须原位二次确认），交接区脉冲置 TRUE 自动消费复位',
    summary: 'FB_Chamber_Auto 提供清晰的 CASE 状态机示例：按下 Start 从 0 进入 10（示例向升降轴交接区写速度 10、位置 50 并置 bMoveAbsolute:=TRUE，由 Motion 接收后自动复位）→ 20 → 30 → 0；运行中 Stop 切 800（不被突发报警打断），Error C/D 切 900（Error A/B 不触发）。',
    callChain: [
      { step: '01', label: '双启停入口仲裁', detail: 'Online 取 FB_Chamber 输入引脚 bUnitAutoStart/Stop；Offline 取 Chamber_Command。', fileId: 'FB_Chamber' },
      { step: '02', label: 'Offline 启动门控', detail: 'HostCommand 校验 Offline + bAtHome + bHomeConfirmed，通过后切 SingleRun。', fileId: 'FB_Chamber_HostCommand' },
      { step: '03', label: '异常/停止统一裁决', detail: '仅 10..799 响应：Error C/D 优先切 900（A/B 不触发），Stop 切 800（不打断 800）。', fileId: 'FB_Chamber_Auto' },
      { step: '04', label: '步 10 交接区写入', detail: 'lrVelocity:=10; lrAbsPosition:=50; bMoveAbsolute:=TRUE（接收方自动复位）。', fileId: 'FB_Chamber_Auto' },
      { step: '05', label: '800 停止 / 900 异常收尾', detail: '向三轴与泵发 bStop:=TRUE，待脉冲消费且三轴停稳（910 另须 C/D 清除）回 0。', fileId: 'FB_Chamber_Auto' },
    ],
    highlights: [
      { title: 'Online / Offline 双入口清晰分离', detail: 'Online 由整机调配通过引脚 bUnitAutoStart/Stop 控制；Offline 由本地 Chamber_Command 控制且必须满足原位与二次确认。' },
      { title: '仅 Error C / D 触发异常状态机', detail: 'Error A（软预警）与 Error B（一般告警）仅上报不中断自动流程；Error C/D 在正常工艺步 10..799 切入 900。' },
      { title: '800 停止流程不被报警打断', detail: '设计约定一旦进入 800 认为已立即进入停机流程，突发报警不打断 800（备注：实际工程具体视工艺与设备安全策略而定）。' },
      { title: '跨任务脉冲免手工复位', detail: '写入交接区的 bMoveAbsolute 与 bStop 置 TRUE 后本块不用复位，由接收方（POU1ms_Motion / 泵块）消费后自动清零。' },
    ],
    referenceTitle: 'FB_Chamber_Auto 状态机步序说明',
    referenceRows: [
      { item: '0（空闲待机）', spec: '等待 _rtrigStart.Q', behavior: '确认无 Stop 且无 Error C/D 后清标志并进入 10 步' },
      { item: '10（示例绝对定位）', spec: 'lrVelocity:=10; lrAbsPosition:=50', behavior: '置 bMoveAbsolute:=TRUE（轴程序接收后自动复位），直转 20' },
      { item: '20 / 30（等待与完成）', spec: 'NOT bMoveAbsolute AND bDone', behavior: '确认脉冲已被消费防误判上次 bDone；30 置 bDone 回 0' },
      { item: '800 / 810（停止流程）', spec: 'Stop 触发 · 不被报警打断', behavior: '下发三轴/泵 bStop:=TRUE，停稳后置 bStopped 回 0' },
      { item: '900 / 910（异常流程）', spec: '仅 Error C / D 触发', behavior: '下发三轴/泵 bStop:=TRUE，停稳且 C/D 均清除后回 0' },
    ],
    boundaries: [
      { label: '非自动态不碰交接区', detail: 'bAutoActive=FALSE 时立即复位内部边沿并 RETURN，绝不与 Manual 模式争抢 AxisCommand。' },
      { label: '防旧 bDone 误跳步', detail: '步 20 必须先核对 NOT stLiftAxisExecute.bMoveAbsolute，避免上一次定位遗留的 bDone 提前通过。' },
      { label: '800 策略可按工艺调整', detail: '当前默认不打断 800 停止流程，若涉及高危工艺需根据风险评估改为允许 Error D 抢占。' },
    ],
    sourceLinks: [
      { fileId: 'FB_Chamber_Auto', sectionId: 'declaration', label: '接口与状态说明' },
      { fileId: 'FB_Chamber_Auto', sectionId: 'implementation', label: 'CASE 状态机源码' },
      { fileId: 'FB_Chamber', sectionId: 'implementation', label: '双入口仲裁接线' },
      { fileId: 'AxisCommand', sectionId: 'declaration', label: 'AxisCommand 契约' },
    ],
  },
  {
    id: 'state-publish',
    order: '06',
    name: '模块状态发布与整包一致性（StatePublish）',
    shortName: '状态发布',
    fbNames: ['FB_Chamber_StatePublish', 'OutputMapping', 'Chamber_State', 'HMI_State'],
    instances: 'fbCH1.fbStatePublish · GVL_HMI.State',
    taskCycle: 'Motion 1 ms → Logic 2 ms → ADS',
    scope: '三轴快照 + 44 项许可 + 四层报警 + Auto 步号 + 双层头尾序号',
    tagline: '独立 FB_Chamber_StatePublish 汇总完整模块状态，头尾序号配对与锁竞争防闪断保护',
    summary: 'FB_Chamber_StatePublish 在 Control 完成后统一汇总模式、工艺循环泵状态、三轴稳定快照、bAxisSnapshotFresh、44 项许可、4 项丢失记录、四层 64 路报警状态与 Auto 步号，以 udiPublishSeq/End 配对写入 Chamber_State；再由 OutputMapping 以 HMI_State 头尾序号整包发布至 GVL_HMI.State。',
    callChain: [
      { step: '01', label: 'ACT_PublishAxisState', detail: 'Motion 1 ms 持 bCH1AxisStateLock 成组写三轴反馈，bCommandReceiverReady 末位置位。', fileId: 'POU1ms_Motion' },
      { step: '02', label: '_st*AxisStable 快照', detail: 'Logic 2 ms 非阻塞取锁更新稳定快照；失败仅置 _bAxisSnapshotFresh:=FALSE 不篡改快照。', fileId: 'POU2ms_Logic' },
      { step: '03', label: 'FB_Chamber 互锁局部降级', detail: '仅在送往 fbInterlock 的副本上置低 ready，对外发布的稳定快照不闪烁。', fileId: 'FB_Chamber' },
      { step: '04', label: 'FB_Chamber_StatePublish', detail: '头尾序号包裹复制模式、三轴快照、44 项许可、stAlarm 与 Auto 状态。', fileId: 'FB_Chamber_StatePublish' },
      { step: '05', label: 'OutputMapping 整包发布', detail: '非零递增 udiSequenceBegin/End 包裹写入 GVL_HMI.State，前 40 B 兼容既有客户端。', fileId: 'OutputMapping' },
    ],
    highlights: [
      { title: '模块状态发布独立成块', detail: 'FB_Chamber_StatePublish 纯只读汇总所有内部状态、许可与报警，不修改命令、许可或物理输出。' },
      { title: '锁竞争防闪断与新鲜度标志', detail: 'POU2ms_Logic 保留 _st*AxisStable，竞争失败仅对互锁局部副本置低 ready；对外发布维持上帧稳定值并用 bAxisSnapshotFresh 标明。' },
      { title: '双层头尾序号防异步撕裂', detail: 'Chamber_State.udiPublishSeq/End 与 HMI_State.udiSequenceBegin/End 均跳过 0 递增，上位机整包 ADS 读取只需核对首尾相等且非零。' },
      { title: '保持既有客户端二进制兼容', detail: 'Chamber_State 前 40 字节顺序和类型完全不变，新增 stAlarm 与 Auto 字段全部追加在尾部序号之前。' },
    ],
    referenceTitle: '状态发布数据契约与一致性机制对照',
    referenceRows: [
      { item: 'Chamber_State（前 40 B）', spec: 'E_ChamberMode + stPump (32 B)', behavior: '保持既有偏移与字段不变，兼容现有客户端按符号读取' },
      { item: 'Chamber_State.stLift/Tilt/SpinAxis', spec: 'AxisState × 3 + bAxisSnapshotFresh', behavior: '锁竞争沿用上帧不闪断，新鲜度标志显式标识是否本扫更新' },
      { item: 'Chamber_State.stPermit / stPermitLost', spec: '44 项许可 + 4 项丢失锁存', behavior: '对应 Chamber_PermitState / Chamber_PermitLostState' },
      { item: 'Chamber_State.stAlarm / nAutoStep', spec: '4×64 报警 + Auto 运行状态', behavior: '含 Error A/B/C/D 汇总、实时/锁存数组与 0/10/20/800/900 步号' },
      { item: 'HMI_State 头尾序号', spec: 'udiSequenceBegin / End', behavior: 'OutputMapping 每扫成对递增包裹 CH1_State 与 aDosingPumpState[1..3]' },
    ],
    boundaries: [
      { label: 'ready ≠ 设备已使能', detail: 'bCommandReceiverReady 仅表示功能块已周期执行，不能代替伺服使能、接线通断或泵初始化判断。' },
      { label: '历史通信值保持', detail: '磁悬浮循环泵 udiCommRpm 在读失败时仍可能保留上次成功值，需结合本笔 bDone 与 uCommErrorID 判定。' },
      { label: 'POU2ms_Logic 未改动', detail: '按当前约定暂未调整 Logic 调用层；OutputMapping 保持原签名，InputMapping 待后续接入调用。' },
    ],
    sourceLinks: [
      { fileId: 'FB_Chamber_StatePublish', sectionId: 'implementation', label: 'FB_Chamber_StatePublish' },
      { fileId: 'Chamber_State', sectionId: 'declaration', label: 'Chamber_State 结构' },
      { fileId: 'Chamber_AlarmState', sectionId: 'declaration', label: 'Chamber_AlarmState' },
      { fileId: 'OutputMapping', sectionId: 'implementation', label: 'OutputMapping' },
      { fileId: 'HMI_State', sectionId: 'declaration', label: 'HMI_State 结构' },
    ],
  },
  {
    id: 'io-mapping',
    order: '07',
    name: '整机 0..16 数组映射与防越界（Input/OutputMapping）',
    shortName: 'I/O 映射',
    fbNames: ['InputMapping', 'OutputMapping', 'IO_List', 'Chamber_Input', 'Chamber_Output'],
    instances: 'GVL_IO.IO_List · GVL_IO.stCH1Input / stCH1Output',
    taskCycle: '整机 Unit 层（物理接线暂不管）',
    scope: 'DI/AI/DO/AO 统一 ARRAY[0..16]，通道 0 不启用且防越界',
    tagline: '坏点改通道号免改业务代码，腔室内外通过 Chamber_Input / Chamber_Output 解耦',
    summary: 'InputMapping 与 OutputMapping 属于整机外部映射而非腔室内部逻辑。IO_List 统一声明 0..16 硬件数组（多出的 0 号元素作为“不启用”占位与越界保护），现场物理通道损坏时只需修改 *_ChannelNumber[k] 指向备用点位 1..16；FB_Chamber 内部通过 stInput 与 stOutput 接收和发布逻辑 I/O。',
    callChain: [
      { step: '01', label: 'IO_List 0..16 硬件数组', detail: '统一声明 InputDI/AI、OutputDO/AO 为 0..16，0 号始终置安全值。', fileId: 'IO_List' },
      { step: '02', label: 'InputMapping 通道重映射', detail: '按 InputDI/AI_ChannelNumber 钳位 1..16，AI 按 Slope/Offset 换算工程量。', fileId: 'InputMapping' },
      { step: '03', label: 'GVL_IO.stCH1Input', detail: '向 FB_Chamber 传递逻辑信号与 *Valid 标志，未启用点不参与误报。', fileId: 'Chamber_Input' },
      { step: '04', label: 'FB_Chamber.stOutput', detail: '腔室内部汇总泵使能/复位、阀门与流量给定逻辑输出。', fileId: 'Chamber_Output' },
      { step: '05', label: 'OutputMapping.ACT_MapPhysicalOutputs', detail: '通过通道号数组写入 1..16 输出点，AO 经换算并钳位到 0..65535。', fileId: 'OutputMapping' },
    ],
    highlights: [
      { title: '0 号占位防越界', detail: '数组从 0 开始声明到 16；通道号为 0 或异常越界（<0 或 >16）时统一落到 0 号安全值并置 *Valid:=FALSE，杜绝运行越界。' },
      { title: '坏点快速重映射', detail: '某个物理 IO 点损坏时，只需在 IO_List.*_ChannelNumber 改填备用通道号 1..16，完全不修改 FB_Chamber 内部逻辑。' },
      { title: '内外边界分离', detail: 'Input/OutputMapping 位于整机 Unit 层，FB_Chamber 只面向语义化的 Chamber_Input 与 Chamber_Output 结构体编程。' },
      { title: '保持 Logic 零改动', detail: 'OutputMapping 保留原 (stCH1State, aDosingState) 参数签名，物理接线与 Logic 调用按计划后续统一接入。' },
    ],
    referenceTitle: '整机 IO_List 数组与逻辑点映射概览',
    referenceRows: [
      { item: 'InputDI / InputAI', spec: 'ARRAY[0..16] OF BOOL / WORD', behavior: '0 号强制 FALSE / 0；1..16 为有效物理通道，AI 带斜率/偏移标定' },
      { item: 'OutputDO / OutputAO', spec: 'ARRAY[0..16] OF BOOL / WORD', behavior: '0 号强制 FALSE / 0；AO 反算工程量后钳位 0..65535' },
      { item: '*_ChannelNumber', spec: 'ARRAY[1..16] OF INT', behavior: '每逻辑点绑定实际通道号；0 表示不启用，坏点可热改备用号' },
      { item: 'Chamber_Input / Output', spec: 'GVL_IO.stCH1Input / Output', behavior: 'FB_Chamber 的逻辑 I/O 边界，*Valid 位直连 Alarm 防误报' },
    ],
    boundaries: [
      { label: '物理接线暂不管', detail: '本次已移除未接线的 AT %Q* 硬绑定，后续按实际硬件点表链接端子。' },
      { label: 'Logic 尚未接入调用', detail: '按当前约定 POU2ms_Logic 暂未改动；InputMapping 已独立成块，待接入时传递 stCH1Input。' },
      { label: '未启用通道保护', detail: '任何未分配或设为 0 的通道均返回安全默认值，禁止把无接线状态当成正常到位。' },
    ],
    sourceLinks: [
      { fileId: 'IO_List', sectionId: 'declaration', label: 'IO_List 0..16' },
      { fileId: 'InputMapping', sectionId: 'implementation', label: 'InputMapping' },
      { fileId: 'OutputMapping', sectionId: 'action-act_mapphysicaloutputs', label: 'ACT_MapPhysicalOutputs' },
      { fileId: 'Chamber_Input', sectionId: 'declaration', label: 'Chamber_Input' },
      { fileId: 'Chamber_Output', sectionId: 'declaration', label: 'Chamber_Output' },
      { fileId: 'GVL_IO', sectionId: 'declaration', label: 'GVL_IO 桥梁' },
    ],
  },
]

export const plcVerificationSummary = {
  baseline: 'TwinCAT 3 PLC Architecture Demo / PlcDemo · sanitized-demo',
  highlights: [
    '静态代码与结构核对覆盖 61 个脱敏示例工程文件（13 个 Control FB、8 个工艺腔室模块、3 个任务、5 个 Unit 含 Input/OutputMapping、29 个 DUT/GVL 含 Chamber_Input/Output/AlarmState、3 个任务配置），XML 解析与 PlcDemo.plcproj 一一对应且全部顶层 GUID 唯一。',
    '按约定保持 POU2ms_Logic 零改动，FB_Chamber 收敛为“Online/Offline 模式管理 + 调用内部功能块”两项职责；FB_Chamber_Alarm / FB_Chamber_Auto / InputMapping / OutputMapping 均已完成源码实现。',
    '当前展示说明：本页代码已对腔室标识、泵厂型号、内网地址、端口与私有协议进行脱敏占位；尚未执行 TwinCAT XAE 全量编译刷新 .tmc、Runtime 加载、物理 IO 接线与实机联调。',
  ],
} as const
