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
  readonly sectionId?: string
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
  readonly id: 'panasonic' | 'yaskawa' | 'mag-pump' | 'dosing-pump'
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
  readonly authority: string
  readonly manualCmd: string
  readonly save: string
  readonly recipe: string
  readonly exit: string
}

export interface PlcModuleBoundary {
  readonly label: string
  readonly detail: string
}

export interface PlcModuleLayerDoc {
  readonly id: 'command' | 'parameters' | 'alarm' | 'manual' | 'interlock' | 'auto' | 'state-publish' | 'io-mapping'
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
    name: '松下伺服轴 · Lift / Tilt',
    shortName: '松下伺服轴',
    fbNames: [
      'FB_AxisPanasonic'
    ],
    instances: 'fbCH1LiftAxis / fbCH1TiltAxis',
    taskCycle: 'MotionTask · 1 ms',
    tagline: '升降和倾斜共用同一套轴控制逻辑',
    summary: '两根轴各有一个实例。手动预设位从持久参数取值，普通定位由 NC 执行。回参请求进入 ACT_Home，单独处理驱动器模式切换。',
    protocol: 'EtherCAT · CiA402 / CoE',
    callChain: [
      {
        step: '01',
        fileId: 'FB_Chamber',
        label: 'ACT_HostCommand',
        sectionId: 'action-act_hostcommand',
        detail: '复制本扫命令，清除采到的请求位。'
      },
      {
        step: '02',
        fileId: 'FB_Chamber_Manual',
        label: '手动分派',
        detail: '检查当前模式和轴状态，写入对应的 AxisCommand。'
      },
      {
        step: '03',
        fileId: 'POU1ms_Motion',
        label: 'Motion 拆包',
        sectionId: 'action-act_unpackaxiscommand',
        detail: '读取参数，将请求交给轴实例，再清掉采到的执行位。'
      },
      {
        step: '04',
        fileId: 'FB_AxisPanasonic',
        label: '伺服与回参',
        detail: '周期调用运动块，并在回参时核对 6098h。'
      }
    ],
    highlights: [
      {
        title: '预设位和直接定位',
        detail: '升降轴可选装卸位、清洗位等预设位。直接定位取命令中的位置和速度。'
      },
      {
        title: '回参反馈独立',
        detail: '从 bCanHome、bHomeBusy 和 uHomeErrorID 追踪受理与退出，普通定位的 bDone 另行发布。'
      }
    ],
    referenceTitle: '关键信号与判断条件',
    referenceRows: [
      {
        item: '6098h',
        spec: 'CoE',
        behavior: '读取并按需写入驱动器回参方式。'
      },
      {
        item: '6060h',
        spec: '运行模式',
        behavior: '回参切入模式 6，随后恢复 CSP 模式 8。'
      },
      {
        item: 'bStandstill',
        spec: '轴反馈',
        behavior: '位置误差和停稳信号共同决定预设位是否到达。'
      }
    ],
    errorCodes: [
      {
        code: '16#80010002',
        meaning: '轴忙或仍在释放'
      },
      {
        code: '16#80010010',
        meaning: '回参总超时'
      },
      {
        code: '16#80010011',
        meaning: '回参方式回读字节数异常'
      }
    ],
    sourceLinks: [
      {
        fileId: 'FB_AxisPanasonic',
        label: 'FB_AxisPanasonic'
      },
      {
        fileId: 'FB_AxisPanasonic',
        label: 'ACT_Home',
        sectionId: 'action-act_home'
      },
      {
        fileId: 'POU1ms_Motion',
        label: 'ACT_UnpackAxisCommand',
        sectionId: 'action-act_unpackaxiscommand'
      },
      {
        fileId: 'AxisCommand',
        label: 'AxisCommand'
      },
      {
        fileId: 'AxisState',
        label: 'AxisState'
      }
    ]
  },
  {
    id: 'yaskawa',
    order: '02',
    name: '安川 DD 轴 · Spin',
    shortName: '安川 DD 轴',
    fbNames: [
      'FB_AxisYaskawa',
      'FB_YaskawaHomeCoE'
    ],
    instances: 'fbCH1SpinAxis',
    taskCycle: 'MotionTask · 1 ms',
    tagline: '旋转定位与驱动器设零走两条路径',
    summary: '装卸片位使用保存角度和手动速度。普通模数定位由 NC 处理，只有显式回参请求才进入 CoE 设零流程。',
    protocol: 'EtherCAT · NC 模数定位 / CoE',
    callChain: [
      {
        step: '01',
        fileId: 'FB_Chamber',
        label: 'ACT_HostCommand',
        sectionId: 'action-act_hostcommand',
        detail: '复制本扫命令，清除采到的请求位。'
      },
      {
        step: '02',
        fileId: 'FB_Chamber_Manual',
        label: '手动分派',
        detail: '检查当前模式和轴状态，写入对应的 AxisCommand。'
      },
      {
        step: '03',
        fileId: 'POU1ms_Motion',
        label: 'Motion 拆包',
        sectionId: 'action-act_unpackaxiscommand',
        detail: '读取参数，将请求交给轴实例，再清掉采到的执行位。'
      },
      {
        step: '04',
        fileId: 'FB_AxisYaskawa',
        label: '旋转控制',
        detail: '处理模数定位、相对运动、速度和停止。'
      },
      {
        step: '05',
        fileId: 'FB_YaskawaHomeCoE',
        label: '独立设零',
        detail: '核对偏移量、应用并保存，向轴块返回结果。'
      }
    ],
    highlights: [
      {
        title: '跨越零点',
        detail: '目标 360° 归一到 0°。位置判断比较直接角差和跨零角差，取较小值。'
      },
      {
        title: '设零完成条件',
        detail: '检查 bCanHome 和去使能状态。设零、保存及 NC 同步完成后才报告 bHomeDone。'
      }
    ],
    referenceTitle: '关键信号与判断条件',
    referenceRows: [
      {
        item: 'nModuloDirection',
        spec: '2',
        behavior: 'Motion 将 2 映射到 MC_Shortest_Way。'
      },
      {
        item: '607Ch',
        spec: 'CoE',
        behavior: '处理单圈设零偏移量。'
      },
      {
        item: 'bSpinAtLoad',
        spec: 'BOOL',
        behavior: '轴停稳且最小角差小于 0.1°。'
      }
    ],
    errorCodes: [
      {
        code: '16#80010007',
        meaning: '设零前置条件未满足'
      },
      {
        code: '16#80010008',
        meaning: '未停稳时请求设定软件坐标'
      }
    ],
    sourceLinks: [
      {
        fileId: 'FB_AxisYaskawa',
        label: 'FB_AxisYaskawa'
      },
      {
        fileId: 'FB_YaskawaHomeCoE',
        label: 'ACT_Transfer',
        sectionId: 'action-act_transfer'
      },
      {
        fileId: 'FB_Chamber',
        label: 'ACT_AxisPosition',
        sectionId: 'action-act_axisposition'
      },
      {
        fileId: 'Chamber_SpinParam',
        label: 'Chamber_SpinParam'
      }
    ]
  },
  {
    id: 'mag-pump',
    order: '03',
    name: '磁悬浮泵 · 工艺循环',
    shortName: '磁悬浮泵',
    fbNames: [
      'FB_MagPump',
      'FB_ModbusChannel'
    ],
    instances: 'fbCH1Pump / fbConverter',
    taskCycle: 'ComTask · 1 ms',
    tagline: '运行使能走硬线，转速和流量走串口',
    summary: 'ComTask 拆包并调用泵驱动，再调用八路转换器。通道 1 接入 CH1，通道 2 至 4 留作本地调试。LogicTask 读取泵快照后映射两路数字输出。',
    protocol: '硬线 I/O · Modbus TCP 转 RTU',
    callChain: [
      {
        step: '01',
        fileId: 'FB_Chamber_Manual',
        label: '手动给定',
        detail: '停止优先，同时设速和设流量时先取转速。'
      },
      {
        step: '02',
        fileId: 'POU1ms_Com',
        label: '命令拆包',
        sectionId: 'action-act_unpackpumpcommand',
        detail: '复制请求与参数，清除已消费位。'
      },
      {
        step: '03',
        fileId: 'FB_MagPump',
        label: '泵驱动',
        detail: '更新硬线输出并提交单笔写请求。'
      },
      {
        step: '04',
        fileId: 'FB_ModbusTcpRtuConverter',
        label: '转换器',
        detail: '各物理串口独立执行。'
      },
      {
        step: '05',
        fileId: 'OutputMapping',
        label: '硬线输出',
        detail: '将逻辑运行使能和复位写入 DO。'
      }
    ],
    highlights: [
      {
        title: '硬线反馈',
        detail: '常闭故障输入断开或收到停止时撤销运行使能。复位使用 1 s 脉冲。'
      },
      {
        title: '两种时间限制',
        detail: '交接时限为 150 ms，单次 Modbus 应答超时为 1 s。可重试的通信错误最多再试两次。'
      }
    ],
    referenceTitle: '关键信号与判断条件',
    referenceRows: [
      {
        item: '16#0004',
        spec: '转速给定',
        behavior: '写入双寄存器。'
      },
      {
        item: '16#000C',
        spec: '流量给定',
        behavior: '检查百分比范围。'
      },
      {
        item: 'udiActualRpm',
        spec: '模拟输入',
        behavior: '实际转速取自本扫 AI，给定成功仍需查看反馈。'
      }
    ],
    errorCodes: [
      {
        code: '16#E1100002',
        meaning: '流量百分比越界'
      },
      {
        code: '16#E1100008',
        meaning: '请求受理超时'
      },
      {
        code: '16#E1100010',
        meaning: '硬线故障或常闭信号断开'
      }
    ],
    sourceLinks: [
      {
        fileId: 'POU1ms_Com',
        label: 'ACT_UnpackPumpCommand',
        sectionId: 'action-act_unpackpumpcommand'
      },
      {
        fileId: 'FB_MagPump',
        label: 'FB_MagPump'
      },
      {
        fileId: 'FB_ModbusChannel',
        label: 'ACT_Transfer',
        sectionId: 'action-act_transfer'
      },
      {
        fileId: 'FB_ModbusTcpRtuConverter',
        label: 'FB_ModbusTcpRtuConverter'
      },
      {
        fileId: 'PumpState',
        label: 'PumpState'
      }
    ]
  },
  {
    id: 'dosing-pump',
    order: '04',
    name: '精密加液泵 · 三路透传',
    shortName: '精密加液泵',
    fbNames: [
      'FB_DosingChannel',
      'FB_DosingPump'
    ],
    instances: 'aDosingChannel[1..3] / fbDosingPump1…3',
    taskCycle: 'ComTask · 1 ms',
    tagline: '分清通道受理、报文应答与机械完成',
    summary: '三路通道各自维护连接和单帧事务。当前 GVL_HMI 没有加液泵手动入口，ComTask 保留底层通信。F_BuildDose 可构造组合指令，当前主循环未调用它。',
    protocol: 'TCP 透传 · OEM 帧',
    callChain: [
      {
        step: '01',
        fileId: 'GVL_Task',
        label: '交接区',
        detail: '每台泵有独立的命令区和反馈。'
      },
      {
        step: '02',
        fileId: 'FB_DosingChannel',
        label: '锁内受理',
        detail: '忙时仅受理停止指令 T，其他请求不排队。'
      },
      {
        step: '03',
        fileId: 'FB_DosingPump',
        label: 'OEM 事务',
        detail: '维护序号、重发、校验和状态字。'
      },
      {
        step: '04',
        fileId: 'FB_TcpPassthroughClient',
        label: 'TCP 收发',
        detail: '维护连接、排空残留数据并接收应答。'
      }
    ],
    highlights: [
      {
        title: '连接持续推进',
        detail: '本扫未取得交接锁时，底层泵实例仍被调用，已受理的通信继续进行。'
      },
      {
        title: '应答的含义',
        detail: 'bDone 表示收到无错应答。机械动作可能仍在执行，需另行判读泵状态。'
      }
    ],
    referenceTitle: '关键信号与判断条件',
    referenceRows: [
      {
        item: 'sCmd',
        spec: 'STRING(80)',
        behavior: '上层提交完整指令正文。'
      },
      {
        item: 'cResponseTimeout',
        spec: '500 ms',
        behavior: '超时后使用相同序号重发，最多两次。'
      },
      {
        item: 'byPumpError',
        spec: '低四位',
        behavior: '从有效应答的状态字提取。'
      }
    ],
    errorCodes: [
      {
        code: '16#E2200001',
        meaning: '透传链路断开'
      },
      {
        code: '16#E2200002',
        meaning: '重发后仍未收到有效应答'
      },
      {
        code: '16#E2200011',
        meaning: '指令无效'
      }
    ],
    sourceLinks: [
      {
        fileId: 'FB_DosingChannel',
        label: 'FB_DosingChannel'
      },
      {
        fileId: 'FB_DosingPump',
        label: 'ACT_OemTransaction',
        sectionId: 'action-act_oemtransaction'
      },
      {
        fileId: 'FB_DosingPump',
        label: 'ACT_ParseResponse',
        sectionId: 'action-act_parseresponse'
      },
      {
        fileId: 'F_BuildDose',
        label: 'F_BuildDose'
      },
      {
        fileId: 'FB_TcpPassthroughClient',
        label: 'FB_TcpPassthroughClient'
      }
    ]
  }
]

export const plcChamberModes: readonly PlcChamberModeRow[] = [
  {
    mode: 'Unknown',
    offline: 'FALSE',
    online: 'FALSE',
    authority: '未确认',
    manualCmd: '不转发',
    save: '禁止',
    recipe: '无',
    exit: '等待仲裁'
  },
  {
    mode: 'Manual',
    offline: 'TRUE',
    online: 'FALSE',
    authority: '本地',
    manualCmd: '按动作判断',
    save: '允许',
    recipe: '无',
    exit: '申请半自动或联机'
  },
  {
    mode: 'SemiAuto',
    offline: 'TRUE',
    online: 'FALSE',
    authority: '本地',
    manualCmd: '不转发',
    save: '禁止',
    recipe: '上位机',
    exit: '申请手动或调度切换'
  },
  {
    mode: 'Online',
    offline: 'FALSE',
    online: 'TRUE',
    authority: '调度',
    manualCmd: '不转发',
    save: '禁止',
    recipe: '调度接口',
    exit: '申请离线'
  }
]

export const plcModuleLayers: readonly PlcModuleLayerDoc[] = [
  {
    id: 'command',
    order: '01',
    name: '本扫命令如何交给腔室',
    shortName: '命令采样',
    fbNames: [
      'FB_Chamber',
      'ACT_HostCommand'
    ],
    instances: 'fbCH1 / _stPlcCommand',
    taskCycle: 'LogicTask · 2 ms',
    tagline: '先复制整包，再逐项清除收到的请求',
    summary: 'LogicTask 通过 VAR_IN_OUT 将 GVL_HMI.stCH1Command 交给腔室。ACT_HostCommand 在模式判断前保存本扫副本，后面的手动和自动程序读取同一份数据。',
    scope: '上位机 → 腔室',
    callChain: [
      {
        step: '01',
        fileId: 'GVL_HMI',
        label: '写入区',
        detail: '命令、配方和参数各有独立入口。'
      },
      {
        step: '02',
        fileId: 'POU2ms_Logic',
        label: '实例绑定',
        detail: '将 CH1 命令区绑定到 stHostCommand。'
      },
      {
        step: '03',
        fileId: 'FB_Chamber',
        label: '采样与清位',
        sectionId: 'action-act_hostcommand',
        detail: '只清副本里为真的请求位，保留参数。'
      }
    ],
    highlights: [
      {
        title: '同扫冲突',
        detail: 'bReqManual 和 bReqSemiAuto 同时为真时，两个本地申请都作废。'
      },
      {
        title: '请求与反馈',
        detail: '清位表示 PLC 采到请求。是否执行还要检查当前模式、设备状态及后续反馈。'
      }
    ],
    referenceTitle: '关键信号与判断条件',
    referenceRows: [
      {
        item: 'stManualSpinAxis',
        spec: '旋转轴',
        behavior: '携带装卸位、模数定位和速度等请求。'
      },
      {
        item: 'stPump',
        spec: '工艺泵',
        behavior: '硬线启停、复位、设速与设流量。'
      },
      {
        item: 'bAlarmReset',
        spec: '腔室',
        behavior: '只清除本腔已消失的报警记录。'
      }
    ],
    boundaries: [
      {
        label: '一次性请求',
        detail: '手动条件不满足时，本次请求不留待下一扫执行。'
      }
    ],
    sourceLinks: [
      {
        fileId: 'GVL_HMI',
        label: 'GVL_HMI'
      },
      {
        fileId: 'Chamber_Command',
        label: 'Chamber_Command'
      },
      {
        fileId: 'FB_Chamber',
        label: 'ACT_HostCommand',
        sectionId: 'action-act_hostcommand'
      },
      {
        fileId: 'POU2ms_Logic',
        label: 'POU2ms_Logic'
      }
    ]
  },
  {
    id: 'parameters',
    order: '02',
    name: '参数从编辑区到持久存储',
    shortName: '参数与位置',
    fbNames: [
      'ACT_SaveAlarmParam',
      'ACT_SaveAxisParam'
    ],
    instances: '_stAxisParam / _stManualAlarmParam',
    taskCycle: 'LogicTask · 2 ms',
    tagline: '两个参数页共用一个持久化写入实例',
    summary: '仅在 Manual 下处理保存。先把 stEdit 复制到腔室持久变量，再发出单扫写入请求。轴位置判断直接读取当前内存值。',
    scope: '编辑 · 保存 · 回读',
    callChain: [
      {
        step: '01',
        fileId: 'GVL_HMI',
        label: '编辑',
        detail: '分别提交轴参数和报警参数。'
      },
      {
        step: '02',
        fileId: 'FB_Chamber',
        label: '选择页面',
        detail: '写入空闲且两页同时申请时，先处理报警页。'
      },
      {
        step: '03',
        fileId: 'FB_Chamber',
        label: '写入与回报',
        sectionId: 'action-act_writepersistentdata',
        detail: '持续调用 WritePersistentData，结束后回填发起页。'
      }
    ],
    highlights: [
      {
        title: '保存失败',
        detail: 'bSaved 为假时检查 udiErrorID 和 A03。写入失败不会自动回滚已复制的内存参数。'
      },
      {
        title: '原位组合',
        detail: '升降轴在装卸位、倾斜轴在原位、旋转轴在装卸位，三者同时成立才置 bAtHome。'
      }
    ],
    referenceTitle: '关键信号与判断条件',
    referenceRows: [
      {
        item: 'stEdit',
        spec: '编辑值',
        behavior: '非手动模式清除保存请求。'
      },
      {
        item: 'stActive',
        spec: '生效值',
        behavior: '位置比较要求轴停稳且偏差小于 0.1。'
      },
      {
        item: 'bBusy / bSaved',
        spec: '写入结果',
        behavior: '写入结束后按页面回报结果。'
      }
    ],
    boundaries: [
      {
        label: '参数来源',
        detail: '压力硬限来自手动默认参数，配方只携带工艺阈值。'
      }
    ],
    sourceLinks: [
      {
        fileId: 'Chamber_AxisSetting',
        label: 'Chamber_AxisSetting'
      },
      {
        fileId: 'Chamber_AlarmSetting',
        label: 'Chamber_AlarmSetting'
      },
      {
        fileId: 'FB_Chamber',
        label: 'ACT_SaveAxisParam',
        sectionId: 'action-act_saveaxisparam'
      },
      {
        fileId: 'FB_Chamber',
        label: 'ACT_SaveAlarmParam',
        sectionId: 'action-act_savealarmparam'
      },
      {
        fileId: 'FB_Chamber',
        label: 'ACT_WritePersistentData',
        sectionId: 'action-act_writepersistentdata'
      },
      {
        fileId: 'FB_Chamber',
        label: 'ACT_AxisPosition',
        sectionId: 'action-act_axisposition'
      }
    ]
  },
  {
    id: 'alarm',
    order: '03',
    name: 'A 至 D 四级报警如何锁存',
    shortName: 'Alarm 报警',
    fbNames: [
      'FB_Chamber_Alarm'
    ],
    instances: 'fbError.stAlarmState',
    taskCycle: 'LogicTask · 2 ms',
    tagline: '实时条件优先，复位只清已消失的记录',
    summary: '四级报警各有 64 个实时位和 64 个记录位。先计算已用点，再遍历 0 至 63，把本扫仍然有效的报警写入记录，按级汇总。',
    scope: '实时位 · 记录位 · 汇总',
    callChain: [
      {
        step: '01',
        fileId: 'FB_Chamber',
        label: '选择阈值',
        detail: '默认使用手动阈值，预留自动步 50 至 500 的配方切换。'
      },
      {
        step: '02',
        fileId: 'FB_Chamber_Alarm',
        label: '实时检测',
        sectionId: 'action-act_realtimealarm',
        detail: 'ACT_RealTimeAlarm 采集输入、设备故障与保存结果。'
      },
      {
        step: '03',
        fileId: 'Chamber_AlarmState',
        label: '锁存汇总',
        detail: 'bErrorC 和 bErrorD 参与自动准入。'
      }
    ],
    highlights: [
      {
        title: '复位时机',
        detail: '持续存在的故障会在同扫再次置位。条件消失后仍需重新提交 bAlarmReset。'
      },
      {
        title: '检测职责',
        detail: '报警块生成状态。模式管理和配方入口读取锁存结果，报警块本身不发运动指令。'
      }
    ],
    referenceTitle: '关键信号与判断条件',
    referenceRows: [
      {
        item: 'A00–A03',
        spec: '提示',
        behavior: '流量、压力、温度预警和参数保存失败。'
      },
      {
        item: 'B00–B01',
        spec: '一般报警',
        behavior: '流量偏离或泵通信错误。'
      },
      {
        item: 'C00–C04',
        spec: '工艺故障',
        behavior: '泵常闭输入断开、三轴故障或压力超过硬限。'
      },
      {
        item: 'D00–D01',
        spec: '严重故障',
        behavior: '急停回路与腔盖反馈异常。'
      }
    ],
    boundaries: [
      {
        label: '已用点',
        detail: '当前实现处理 A、B、C、D 四组，未用下标为保留位。'
      }
    ],
    sourceLinks: [
      {
        fileId: 'FB_Chamber_Alarm',
        label: 'ACT_RealTimeAlarm',
        sectionId: 'action-act_realtimealarm'
      },
      {
        fileId: 'FB_Chamber_Alarm',
        label: 'FB_Chamber_Alarm'
      },
      {
        fileId: 'Chamber_AlarmState',
        label: 'Chamber_AlarmState'
      },
      {
        fileId: 'Chamber_AlarmParam',
        label: 'Chamber_AlarmParam'
      }
    ]
  },
  {
    id: 'interlock',
    order: '04',
    name: '谁拥有本扫控制权',
    shortName: '模式仲裁',
    fbNames: [
      'FB_Chamber',
      'ACT_ManageMode'
    ],
    instances: '_eMode / _bAutoPermit',
    taskCycle: 'LogicTask · 2 ms',
    tagline: '先检查调度请求，再处理本地模式申请',
    summary: '实例初始为 Manual。fbAuto.bBusy 时保持原模式。进入 SemiAuto 或 Online 需要三轴分别空闲且停稳，并且没有 C、D 级锁存报警。',
    scope: 'Manual · SemiAuto · Online',
    callChain: [
      {
        step: '01',
        fileId: 'FB_Chamber_Alarm',
        label: '报警汇总',
        detail: '读取 bErrorC 与 bErrorD。'
      },
      {
        step: '02',
        fileId: 'FB_Chamber',
        label: '自动准入',
        sectionId: 'action-act_managemode',
        detail: '逐轴检查 bBusy 和 bStandstill。'
      },
      {
        step: '03',
        fileId: 'Chamber_SchedulerInput',
        label: '请求仲裁',
        detail: '调度请求优先，互相冲突时保持原模式。'
      },
      {
        step: '04',
        fileId: 'FB_Chamber',
        label: '撤回请求',
        sectionId: 'action-act_managemode',
        detail: '退出手动时清除尚未被消费的普通请求。'
      }
    ],
    highlights: [
      {
        title: '离线的两种状态',
        detail: 'Manual 处理本地手动请求。SemiAuto 仍为离线模式，只在满足条件时接收上位机配方。'
      },
      {
        title: '切换边界',
        detail: '进入自动的条件不含 bAtHome。退出手动保留停止、去使能和参数，已被设备取走的命令不会被此处撤销。'
      }
    ],
    referenceTitle: '关键信号与判断条件',
    referenceRows: [
      {
        item: 'bReqOnline',
        spec: '调度 → 腔室',
        behavior: '满足公共条件时切入 Online。'
      },
      {
        item: 'bReqOffline',
        spec: '调度 → 腔室',
        behavior: '无冲突且自动空闲时回到 Manual。'
      },
      {
        item: 'bReqSemiAuto',
        spec: '本地 → 腔室',
        behavior: '调度无申请时由 Manual 切入。'
      }
    ],
    boundaries: [
      {
        label: '调度状态',
        detail: 'Scheduler 目前为空，Online 分支可从接口和代码阅读。'
      }
    ],
    sourceLinks: [
      {
        fileId: 'FB_Chamber',
        label: 'ACT_ManageMode',
        sectionId: 'action-act_managemode'
      },
      {
        fileId: 'E_ChamberMode',
        label: 'E_ChamberMode'
      },
      {
        fileId: 'Chamber_SchedulerInput',
        label: 'Chamber_SchedulerInput'
      },
      {
        fileId: 'Chamber_SchedulerOutput',
        label: 'Chamber_SchedulerOutput'
      }
    ]
  },
  {
    id: 'manual',
    order: '05',
    name: '一次手动动作如何分派',
    shortName: '手动控制',
    fbNames: [
      'FB_Chamber_Manual'
    ],
    instances: 'fbManual',
    taskCycle: 'LogicTask · 2 ms',
    tagline: '每台设备按自身条件选取本扫请求',
    summary: '只有 Manual 模式会转发请求。轴先判断去使能、停止、复位、使能和回参，随后才检查定位与速度条件。泵独立判断硬线命令和串口给定。',
    scope: '三轴 · 工艺泵',
    callChain: [
      {
        step: '01',
        fileId: 'FB_Chamber_Manual',
        label: '分支选择',
        detail: '按设备状态和请求优先级分派。'
      },
      {
        step: '02',
        fileId: 'GVL_Task',
        label: '写入执行区',
        detail: '先写运动参数，再置相应请求位。'
      },
      {
        step: '03',
        fileId: 'POU1ms_Motion',
        label: '三轴',
        detail: '拆包至三个轴实例。'
      },
      {
        step: '04',
        fileId: 'POU1ms_Com',
        label: '工艺泵',
        detail: '独立拆包并处理硬线与通信。'
      }
    ],
    highlights: [
      {
        title: '普通运动',
        detail: '轴已使能、无错误、不忙且未在运动时才进入定位分支。预设位优先于直接输入。'
      },
      {
        title: '泵请求冲突',
        detail: '停止优先。复位要求运行和复位输出均为假。两个给定同扫到达时选转速。'
      }
    ],
    referenceTitle: '关键信号与判断条件',
    referenceRows: [
      {
        item: 'bHome',
        spec: '轴块判断',
        behavior: '手动模块转交回参，条件由轴块判断。'
      },
      {
        item: 'bLoadMode',
        spec: 'Spin',
        behavior: '装卸位按最短路径发模数定位。'
      },
      {
        item: 'bStop',
        spec: '泵',
        behavior: '同一扫描跳过启停以外的给定处理。'
      }
    ],
    boundaries: [
      {
        label: '请求生命周期',
        detail: '没有统一的动作许可表。未通过手动分支的请求不会自动重试。'
      }
    ],
    sourceLinks: [
      {
        fileId: 'FB_Chamber_Manual',
        label: 'FB_Chamber_Manual'
      },
      {
        fileId: 'Chamber_ManualLiftCommand',
        label: 'Chamber_ManualLiftCommand'
      },
      {
        fileId: 'Chamber_ManualTiltCommand',
        label: 'Chamber_ManualTiltCommand'
      },
      {
        fileId: 'Chamber_ManualSpinCommand',
        label: 'Chamber_ManualSpinCommand'
      },
      {
        fileId: 'GVL_Task',
        label: 'GVL_Task'
      }
    ]
  },
  {
    id: 'auto',
    order: '06',
    name: '两种模式如何接收单次配方',
    shortName: 'Auto 配方',
    fbNames: [
      'FB_Chamber_Auto'
    ],
    instances: 'fbAuto / _stActiveRecipe',
    taskCycle: 'LogicTask · 2 ms',
    tagline: '同一份执行配方，两个互斥来源',
    summary: '当 nStep 为 0、自动空闲且没有 C/D 级报警时，根据 eMode 选择配方来源。当前 Chamber_Recipe 只包含 stProcessAlarm。',
    scope: '第 0 步 · 配方接收',
    callChain: [
      {
        step: '01',
        fileId: 'Chamber_Recipe',
        label: '配方内容',
        detail: '工艺报警阈值。'
      },
      {
        step: '02',
        fileId: 'FB_Chamber_Auto',
        label: '选择来源',
        detail: '半自动取 stHostRecipe，在线取 stSchedulerIn.stRecipe。'
      },
      {
        step: '03',
        fileId: 'FB_Chamber',
        label: '返回确认',
        sectionId: 'action-act_publishscheduler',
        detail: 'ACT_PublishScheduler 将 bRecipeAccepted 交给调度接口。'
      }
    ],
    highlights: [
      {
        title: 'SemiAuto',
        detail: 'bAutoStart 为真且 bAutoStop 为假时复制上位机配方。该分支不置在线确认位。'
      },
      {
        title: 'Online',
        detail: 'bNewRecipe 为真且尚未确认时复制一次。保持请求不会重复覆盖，撤销请求或离开 Online 后清除确认。'
      }
    ],
    referenceTitle: '关键信号与判断条件',
    referenceRows: [
      {
        item: 'nStep = 0',
        spec: '接收入口',
        behavior: '当前实现到此为止。'
      },
      {
        item: 'bRecipeAccepted',
        spec: '在线回执',
        behavior: '表示已锁存配方，工艺完成另有字段。'
      },
      {
        item: '50…500',
        spec: '阈值选择',
        behavior: '顶层预留的工艺窗口，当前 Auto 没有推进到这些步骤。'
      }
    ],
    boundaries: [
      {
        label: '实现范围',
        detail: '尚无后续加工、自动停止与恢复步骤，也没有机器人交接执行逻辑。'
      }
    ],
    sourceLinks: [
      {
        fileId: 'FB_Chamber_Auto',
        label: 'FB_Chamber_Auto'
      },
      {
        fileId: 'Chamber_Recipe',
        label: 'Chamber_Recipe'
      },
      {
        fileId: 'Chamber_ProcessAlarmParam',
        label: 'Chamber_ProcessAlarmParam'
      },
      {
        fileId: 'Chamber_SchedulerInput',
        label: 'Chamber_SchedulerInput'
      },
      {
        fileId: 'FB_Chamber',
        label: 'ACT_PublishScheduler',
        sectionId: 'action-act_publishscheduler'
      }
    ]
  },
  {
    id: 'state-publish',
    order: '07',
    name: '设备快照如何变成 HMI 状态包',
    shortName: '状态发布',
    fbNames: [
      'ACT_PublishHMI',
      'StatePublish'
    ],
    instances: 'GVL_HMI.State',
    taskCycle: 'LogicTask · 2 ms',
    tagline: '两组反馈分别取锁，整包使用同一对序号',
    summary: 'LogicTask 独立读取三轴组和工艺泵快照。哪一组取锁失败，就沿用该组上次成功读取的值。腔室汇总状态，输出映射结束后由 StatePublish 发布。',
    scope: '设备 → 腔室 → 上位机',
    callChain: [
      {
        step: '01',
        fileId: 'GVL_Task',
        label: '两组快照',
        detail: '三轴一组，泵单独一组。'
      },
      {
        step: '02',
        fileId: 'FB_Chamber',
        label: 'ACT_PublishHMI',
        sectionId: 'action-act_publishhmi',
        detail: '填入模式、三轴、泵、报警和自动流程状态。'
      },
      {
        step: '03',
        fileId: 'StatePublish',
        label: '整包写入',
        detail: '依次写入首序号、CH1_State 和尾序号。'
      }
    ],
    highlights: [
      {
        title: '实际值来源',
        detail: '泵状态先复制通信反馈，再用本扫模拟量更新实际转速和流量。'
      },
      {
        title: '读包规则',
        detail: '读取方核对 udiSequenceBegin 和 udiSequenceEnd 相等且非零。不满足时丢弃本次读数。'
      }
    ],
    referenceTitle: '关键信号与判断条件',
    referenceRows: [
      {
        item: 'bCH1AxisStateLock',
        spec: 'Motion ↔ Logic',
        behavior: '三根轴一起更新。'
      },
      {
        item: 'bCH1PumpStateLock',
        spec: 'Com ↔ Logic',
        behavior: '独立更新泵反馈。'
      },
      {
        item: '_udiSeq',
        spec: 'UDINT',
        behavior: '逐扫递增，回绕时跳过零。'
      }
    ],
    boundaries: [
      {
        label: '时间差',
        detail: '首尾序号用于检查读包一致性，两组设备反馈仍可能来自不同周期。'
      }
    ],
    sourceLinks: [
      {
        fileId: 'POU2ms_Logic',
        label: 'POU2ms_Logic'
      },
      {
        fileId: 'FB_Chamber',
        label: 'ACT_PublishHMI',
        sectionId: 'action-act_publishhmi'
      },
      {
        fileId: 'StatePublish',
        label: 'StatePublish'
      },
      {
        fileId: 'HMI_State',
        label: 'HMI_State'
      },
      {
        fileId: 'Chamber_State',
        label: 'Chamber_State'
      },
      {
        fileId: 'GVL_Task',
        label: 'GVL_Task'
      }
    ]
  },
  {
    id: 'io-mapping',
    order: '08',
    name: '通道表如何连接物理 I/O',
    shortName: 'I/O 映射',
    fbNames: [
      'InputMapping',
      'OutputMapping'
    ],
    instances: 'GVL_IO.IO_List',
    taskCycle: 'LogicTask · 2 ms',
    tagline: '输入在腔室调用前换算，输出在调用后重建',
    summary: '逻辑点通过通道表索引 0 至 16 的物理数组。每扫清零输入占位通道，输出先整体清空，再写入运行使能与复位，最后清零 0 号输出。',
    scope: '3 DI · 4 AI · 2 DO',
    callChain: [
      {
        step: '01',
        fileId: 'InputMapping',
        label: '映射输入',
        detail: '获取回路、盖板、泵状态和四路模拟量。'
      },
      {
        step: '02',
        fileId: 'POU2ms_Logic',
        label: '调用腔室',
        detail: '传入 stCH1Input，接收 stCH1Output。'
      },
      {
        step: '03',
        fileId: 'OutputMapping',
        label: '重建输出',
        detail: '写入工艺泵硬线输出。'
      },
      {
        step: '04',
        fileId: 'StatePublish',
        label: '发布状态',
        detail: '单独写入上位机状态包。'
      }
    ],
    highlights: [
      {
        title: '模拟量标定',
        detail: '原始值乘斜率再加偏移。泵转速换算后限制为非负并转换为 UDINT。'
      },
      {
        title: '改通道',
        detail: '每扫重建 DO 和 AO 数组，避免旧通道保留上次写值。'
      }
    ],
    referenceTitle: '关键信号与判断条件',
    referenceRows: [
      {
        item: 'InputDI',
        spec: '1…3',
        behavior: '急停回路、腔盖和泵常闭故障输入。'
      },
      {
        item: 'InputAI',
        spec: '1…4',
        behavior: '流量、压力、温度、转速。'
      },
      {
        item: 'OutputDO',
        spec: '1…2',
        behavior: '运行使能与复位脉冲。'
      }
    ],
    boundaries: [
      {
        label: '配置限制',
        detail: '通道 0 表示停用。程序直接索引通道表，未实现越界检查或重复分配检测。'
      }
    ],
    sourceLinks: [
      {
        fileId: 'InputMapping',
        label: 'InputMapping'
      },
      {
        fileId: 'OutputMapping',
        label: 'OutputMapping'
      },
      {
        fileId: 'IO_List',
        label: 'IO_List'
      },
      {
        fileId: 'GVL_IO',
        label: 'GVL_IO'
      },
      {
        fileId: 'Chamber_Input',
        label: 'Chamber_Input'
      },
      {
        fileId: 'Chamber_Output',
        label: 'Chamber_Output'
      }
    ]
  }
]

export const plcVerificationSummary = {
  baseline: 'TwinCAT 3 · PlcDemo',
  highlights: [
    '脱敏源码保留配置中的三项周期任务。CH1 已接入逻辑任务，辅助工位仅有调用骨架。',
    '自动程序实现配方接收。整机调度、进出片握手执行与后续工艺步骤仍待实现。',
    '本页按静态源码解释调用关系。设备地址已替换，未验证现场 I/O、运动、通信或安全功能。',
  ],
}
