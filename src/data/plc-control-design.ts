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
  readonly id: 'panasonic' | 'yaskawa' | 'panshi' | 'duke' | 'valves'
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

export interface PlcInterlockPillar {
  readonly index: string
  readonly title: string
  readonly subtitle: string
  readonly points: readonly string[]
  readonly sourceLinks: readonly PlcSourceLink[]
}

export const plcControlDevices: readonly PlcControlDeviceDoc[] = [
  {
    id: 'panasonic',
    order: '01',
    name: '松下伺服轴（Lift / Tilt）',
    shortName: '松下伺服轴',
    fbNames: ['FB_AxisPanasonic'],
    instances: 'fbPLT1LiftAxis / fbPLT1TiltAxis',
    taskCycle: 'MotionTask · 1 ms',
    protocol: 'EtherCAT · CiA402 PDO + 6098h CoE 回参',
    tagline: '控制字/模式 PDO 拼接、双速度实例乒乓与驱动器内部回参交接',
    summary: '面向升降轴与倾斜轴的统一伺服控制功能块。普通运行由块内拼接 NC 控制字低/高字节并输出 6040h/6060h；显式触发 bHome 时按 SDO 核对 6098h 并切入模式 6 执行回参，完成后恢复 CSP（模式 8）。',
    callChain: [
      { step: '01', label: 'FB_PLT_HostCommand', detail: '采样上位机 11 项轴脉冲并取上升沿，单拍消费后清零。', fileId: 'FB_PLT_HostCommand' },
      { step: '02', label: 'FB_PLT_Manual', detail: '逐条核对 fbInterlock 对应动作许可后写入 GVL_Task。', fileId: 'FB_PLT_Manual' },
      { step: '03', label: 'POU1ms_Motion', detail: '拆包请求、传入 bExecutePermit 与 bHomePermit，每扫调用实例。', fileId: 'POU1ms_Motion' },
      { step: '04', label: 'FB_AxisPanasonic', detail: '无条件调用 MC2 与 SDO 块，维护 CiA402 控制字与回参状态机。', fileId: 'FB_AxisPanasonic' },
      { step: '05', label: 'ACT_PublishAxisState', detail: '在 bPLT1AxisStateLock 保护下成组发布三轴状态快照。', fileId: 'POU1ms_Motion' },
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
    instances: 'fbPLT1SpinAxis',
    taskCycle: 'MotionTask · 1 ms',
    protocol: 'EtherCAT · NC 独占 PDO + 独立 CoE 设零邮箱',
    tagline: '单圈 0~360° 模数对位、最短路径选择与 607Ch/1010:01h 单圈设零',
    summary: '面向 PLT1 旋转轴的控制功能块。普通运行完全由 NC 管理驱动器控制字和模式，不复制松下 PDO 拼接；仅在维修显式触发 bHome 时调用 FB_YaskawaHomeCoE，通过邮箱读取 6064h 计算单圈补数并写入 607Ch、经 2700h 生效与回读核验后执行 1010:01h 固化。',
    callChain: [
      { step: '01', label: 'GVL_HMI.stPLT1Command', detail: '写入目标角度 lrModuloPosition 与方向 nModuloDirection（1~4）。', fileId: 'GVL_HMI' },
      { step: '02', label: 'FB_PLT_Manual', detail: '核对旋转轴逐动作许可后写入 GVL_Task.stPLT1SpinAxisExecute。', fileId: 'FB_PLT_Manual' },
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
    id: 'panshi',
    order: '03',
    name: '磐石磁悬浮泵',
    shortName: '磐石泵',
    fbNames: ['FB_PanShiPump', 'FB_ModbusChannel', 'FB_ModbusTcpRtuConverter'],
    instances: 'fbCathodePump / aPumpDebug[2..4] · fbConverter',
    taskCycle: 'LogicTask 2 ms + ComTask 1 ms',
    protocol: '硬线 DO/DI + 1 转 8 Modbus TCP/RTU 网关（192.168.3.201:5001~5008）',
    tagline: '硬线启停与按需串口读写双路径分离，锁内撤回未受理写请求',
    summary: '启停与 1 s 复位脉冲直接走硬线 DO，独立于 RS485 忙闲；设转速、设流量百分比、读转速走 1 转 8 非存储型 Modbus 网关，空闲时不轮询。每路物理串口独占一个 ST_ModbusChannel 与 FB_ModbusChannel 单笔队列。',
    callChain: [
      { step: '01', label: 'FB_PLT_Manual', detail: '硬线命令按“停止 > 复位 > 启动”互斥转发，停止同扫不转串口请求。', fileId: 'FB_PLT_Manual' },
      { step: '02', label: 'FB_PLT_ComponentControl', detail: '连接硬线常闭故障输入、两类许可与独占通道 aModbusGateway1[1]。', fileId: 'FB_PLT_ComponentControl' },
      { step: '03', label: 'FB_PanShiPump', detail: '立即处理硬线 DO；锁存 Modbus 参数，取锁后填 stComm 并置 SetStart。', fileId: 'FB_PanShiPump' },
      { step: '04', label: 'FB_ModbusChannel', detail: 'Com 锁内复核 SetStart，置 Busy 后在锁外调用 TF6250，最多重试 2 次。', fileId: 'FB_ModbusChannel' },
      { step: '05', label: 'ACT_DriveConverter', detail: '收尾读取高字在前的 32 位转速并独立输出通信诊断 uCommErrorID。', fileId: 'FB_PanShiPump' },
    ],
    highlights: [
      { title: '硬线故障断线安全型', detail: 'bFaultInputNC 为常闭输入（TRUE 正常，FALSE 故障或断线），未接线或断开当拍拉低 bRunEnableOut 并报 16#E1100010，不阻塞串口诊断。' },
      { title: '100 ms 交接超时与锁内撤回', detail: '取锁与等待 Com 受理共用 100 ms。停止或撤许可时，Logic 在锁内撤回尚未被 Com 取走的写请求；已受理事务继续收尾。' },
      { title: '8 路串口互不阻塞', detail: 'FB_ModbusTcpRtuConverter 为 8 个物理串口各实例化独立 FB_ModbusChannel，单次底层超时 1 s，8001/8002/8003 直接结束，通信错与 8004 最多再试 2 次。' },
      { title: '流量百分比放大与边界防护', detail: '0.0~100.0% 范围检查（含 NaN 防护），合法值乘 10 后按零基地址、高字在前写入两个保持寄存器。' },
    ],
    referenceTitle: 'Modbus 寄存器与硬线信号映射（零基地址，高字在前）',
    referenceRows: [
      { item: '设定转速 (bSetSpeed)', spec: 'FC16 · 16#0004（2 寄存器）', behavior: '如 500 RPM 写入 0000 01F4，仅设参数不拉高启动 DO' },
      { item: '设定流量 (bSetFlow)', spec: 'FC16 · 16#000C（2 寄存器）', behavior: '0~100% 放大 10 倍，如 12.5% 写入 125（0000 007D）' },
      { item: '读取转速 (bReadSpeedTest)', spec: 'FC04 · 16#0000（2 寄存器）', behavior: '成功后合并高/低字更新 udiCommRpm，读失败保留旧值' },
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
      { fileId: 'FB_PanShiPump', sectionId: 'action-act_driveconverter', label: 'ACT_DriveConverter' },
      { fileId: 'FB_PanShiPump', sectionId: 'action-act_setcommdata', label: 'ACT_SetCommData' },
      { fileId: 'FB_ModbusChannel', sectionId: 'implementation', label: 'FB_ModbusChannel' },
      { fileId: 'FB_ModbusTcpRtuConverter', sectionId: 'declaration', label: '8 路网关封装' },
    ],
  },
  {
    id: 'duke',
    order: '04',
    name: '度科 SP60-1A 注射泵',
    shortName: '度科注射泵',
    fbNames: ['FB_DuKePump', 'FB_DuKeChannel', 'FB_TcpPassthroughClient'],
    instances: 'aDuKeManual[1..3] · aDosingChannel[1..3] · fbDosingPump1..3',
    taskCycle: 'LogicTask 2 ms + ComTask 1 ms',
    protocol: 'TCP 透传 OEM 自由协议（192.168.3.202:5001~5003，地址 31h~33h）',
    tagline: 'OEM 帧序号/REP 去重校验、多行程定量拆分与许可撤销 T 中止',
    summary: '三台注射泵纯走 TCP 透传无硬线启停。底层 FB_TcpPassthroughClient 管理长连接保活、排空残留字节与递增接收序号；上层 FB_DuKePump 封装 [STX][Addr][Seq/REP][ASCII][ETX][XOR] 协议帧、应答形态校验与多行程拆分加液。',
    callChain: [
      { step: '01', label: 'FB_DuKeManual', detail: '维持持续电平 bEnable，单命令过滤并执行 100 ms SetStart 超时监控。', fileId: 'FB_DuKeManual' },
      { step: '02', label: 'ST_DuKeChannel', detail: 'TestAndSet 互斥交接命令快照、Busy 与 DosingPumpState。', fileId: 'ST_DuKeChannel' },
      { step: '03', label: 'FB_DuKeChannel', detail: '注入通道标定（250 µL / 6000 步 / Z1R），同步 Busy 至主流程结束。', fileId: 'FB_DuKeChannel' },
      { step: '04', label: 'FB_DuKePump', detail: '运行业务状态机与 OEM 事务引擎：预查 Q/? → 动作帧 → 200 ms 轮询 Q。', fileId: 'FB_DuKePump' },
      { step: '05', label: 'FB_TcpPassthroughClient', detail: '非阻塞 Socket 收发、发送前排空残留、异常退避 3 s 重连。', fileId: 'FB_TcpPassthroughClient' },
    ],
    highlights: [
      { title: '流式拼帧与应答形态防错配', detail: '按 udiRxSeq 增量接收，丢弃迟到帧后保留同分片后续字节继续扫描；对 ?（非空纯数字）及 Q/移动指令（空正文）严格校验形态。' },
      { title: '重发 REP 去重与原泵错保留', detail: '单帧应答超时 500 ms 最多重发 2 次并置 REP 位防重复执行；重发耗尽且收尾完成后主动重建连接。泵错与 T 中止重叠时保留首错。' },
      { title: '超满行程自动多轮拆分', detail: '当前通道按 250 µL / 6000 步（24000 步/mL）换算，如 300 µL（7200 步）自动拆为 6000 + 1200 步两轮，仅在每轮确认空闲后累加已完成量。' },
      { title: '写速预查与中止语义清晰', detail: '写速前先查 Q 确认空闲，预查期间若命令许可撤销则锁存并报 16#E2200018。断线、T 中止或撤许可后不自动初始化、不自动补液。' },
    ],
    referenceTitle: 'OEM 协议指令与工程标定（250 µL / 6000 步）',
    referenceRows: [
      { item: '初始化 (bInit)', spec: 'Q → Z1R → Q 轮询', behavior: '250 µL 半力初始化，完成后置 bInitialized 与 bReady' },
      { item: '定量加液 (bDispense)', spec: 'Q → ? → V<速>I A<步>O A0 R → Q', behavior: '如 60 µL / 600 步/s 生成 V600IA1440OA0R；0 速度取默认值 800' },
      { item: '读/写速度', spec: '?2 / Q → V<速>R', behavior: '写速后清 bVelocityValid 需重新读取确认' },
      { item: '中止 / 切阀 / 绝对定位', spec: 'T / IR / OR / V<速>A<步>R', behavior: 'T 中止清初始化与位置有效位，下次加液前必须重新初始化' },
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
      { fileId: 'FB_DuKePump', sectionId: 'action-act_mainstatemachine', label: 'ACT_MainStateMachine' },
      { fileId: 'FB_DuKePump', sectionId: 'action-act_oemtransaction', label: 'ACT_OemTransaction' },
      { fileId: 'FB_DuKePump', sectionId: 'action-act_tryparseoemresponse', label: 'ACT_TryParseOemResponse' },
      { fileId: 'FB_DuKeChannel', sectionId: 'implementation', label: 'FB_DuKeChannel 标定' },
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

export const plcInterlockPillars: readonly PlcInterlockPillar[] = [
  {
    index: '01',
    title: '40 项逐动作命令许可 + 4 项执行许可',
    subtitle: 'FB_PLT_Interlock + FB_PLT_Alarm',
    points: [
      '按操作员可发起的动作逐项计算 BOOL 许可：三轴各 11 项、阴极泵 6 项、腔室原位确认 1 项，共 40 项。',
      '执行许可独立于 Busy 与反馈锁：撤销即刻停机/断使能，由 FB_PLT_Alarm（fbError）记录 TRUE→FALSE 下降沿，恢复后不自动续跑。',
      '退出 Manual 当拍撤回三轴 8 项未消费的普通请求脉冲，保留 Stop / Disable / Halt，避免跨模式残留动作。',
    ],
    sourceLinks: [
      { fileId: 'FB_PLT', sectionId: 'implementation', label: 'FB_PLT 编排' },
      { fileId: 'FB_PLT_Interlock', sectionId: 'implementation', label: '40 项许可' },
      { fileId: 'FB_PLT_Alarm', sectionId: 'implementation', label: '许可丢失记录' },
    ],
  },
  {
    index: '02',
    title: '原位二次确认 Reset 与泵硬线互斥',
    subtitle: 'FB_PLT_HostCommand + FB_PLT_Manual',
    points: [
      '40 路原始请求先取上升沿再判许可；改变设备状态的人工尝试（含被互锁拒绝的尝试）立即撤销 bHomeConfirmed，单纯读转速不取消。',
      '置位与保持统一使用 bHomeConfirmPermit := bManualLicensing AND bAtHome，单次启动消耗确认，跑片回原位后仍须重新按 Reset。',
      '阴极泵硬线命令按“停止 > 复位 > 启动”单扫仅转一条；仅当 bRunEnableOut 与 bResetOut 均为 FALSE 时才允许复位。',
    ],
    sourceLinks: [
      { fileId: 'FB_PLT_HostCommand', sectionId: 'implementation', label: '原位二次确认' },
      { fileId: 'FB_PLT_Manual', sectionId: 'implementation', label: '硬线互斥转发' },
      { fileId: 'E_PLTMode', sectionId: 'declaration', label: 'E_PLTMode 枚举' },
    ],
  },
  {
    index: '03',
    title: '三任务周期分工与非阻塞跨任务交接',
    subtitle: 'Motion 1 ms · Logic 2 ms · Com 1 ms',
    points: [
      'PLT1 三轴状态由 MotionTask 与 LogicTask 通过 Tc2_System.TestAndSet(bPLT1AxisStateLock) 成组发布与读取，消除半帧撕裂。',
      '锁竞争时仅置低 bCommandReceiverReady 关闭依赖就绪的手动入口，停止、去使能与执行许可更新不受阻塞。',
      '两类泵各自沿用通道锁 + SetStart / Busy 握手，Com 锁外执行网络收发；度科泵 bEnable 为持续电平长连接，写一次 TRUE 保持即可。',
    ],
    sourceLinks: [
      { fileId: 'GVL_Task', sectionId: 'declaration', label: 'GVL_Task 共享区' },
      { fileId: 'POU2ms_Logic', sectionId: 'implementation', label: 'POU2ms_Logic' },
      { fileId: 'POU1ms_Com', sectionId: 'implementation', label: 'POU1ms_Com' },
      { fileId: 'FB_DuKeManual', sectionId: 'implementation', label: 'FB_DuKeManual' },
    ],
  },
]

export const plcVerificationSummary = {
  baseline: 'TwinCAT Template Project / Untitled1 · master 11efbdd',
  highlights: [
    '静态代码与手册核对覆盖 53 个工程源文件（13 个 Control FB、7 个 PLT 模块、3 个任务、5 个 Unit、22 个 DUT/GVL、3 个任务配置）。',
    '离线条件模拟通过：1,536 组阴极泵运行/复位互斥组合、64 组原位确认置位与撤销组合，全部符合设计约定。',
    '当前验证边界：尚未执行最新一轮 TwinCAT XAE 全量编译、Runtime 加载与实机联调；PLT 外部执行条件现为 TRUE 占位，Lift/Tilt 及磐石泵硬线 IO 链接将在后续联调前补齐。',
  ],
} as const
