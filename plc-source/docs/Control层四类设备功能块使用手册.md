# Control 层四类设备功能块使用手册

适用工程为 **TwinCAT Template Project / Untitled1**。本版依据 PLT 逐动作许可设计与本地 ST 源码整理。示例用于读程序和编写顺控，未经过 TwinCAT 编译或实机验证。示例速度、位置和量筒参数需要按实际设备核定。

[快速使用](#quick) · [两种轴的共同用法](#axis) · [松下轴](#panasonic) · [安川轴](#yaskawa) · [磐石泵](#panshi) · [度科泵](#duke) · [自动程序](#auto) · [故障速查](#errors)

<a id="quick"></a>

## 1　现有设备从哪里发命令

**已有设备每个周期都在调用。** 在线调试只需要向命令结构写参数和请求位。新增自动程序时，先由手动／自动仲裁选出一份命令，再送给现有执行路径。不要在另一个任务重复调用同一台设备的实例。

| 设备与功能块 | 当前执行位置 | 手动命令入口 | 状态读取位置 |
|---|---|---|---|
| PLT1 Lift、Tilt · `FB_AxisPanasonic` | Motion 1 ms，`fbPLT1LiftAxis`、`fbPLT1TiltAxis` | `GVL_HMI.stPLT1Command.stLiftAxis` 或 `.stTiltAxis` | `GVL_Task.stPLT1LiftAxisState` 或 `GVL_Task.stPLT1TiltAxisState` |
| PLT1 Spin · `FB_AxisYaskawa` | Motion 1 ms，`fbPLT1SpinAxis` | `GVL_HMI.stPLT1Command.stSpinAxis` | `GVL_Task.stPLT1SpinAxisState` |
| PLT1 磐石泵 · `FB_PanShiPump` | Logic 2 ms，`FB_PLT_ComponentControl.fbCathodePump` | `GVL_HMI.stPLT1Command.stPump` | `GVL_Task.stPLT1PumpState` 或 `GVL_HMI.State.PLT1_State.stPump` |
| 度科泵 1～3 · `FB_DuKePump` | Com 1 ms，`fbDosingPump1`～`fbDosingPump3` | `GVL_HMI.aDuKePumpCommand[i]`，`i = 1..3` | `GVL_HMI.State.aDuKePumpState[i]`，包含交接状态 |

当前 `OutputMapping` 发布两类泵的状态。三根轴的反馈请看 `GVL_Task`，当前 `GVL_HMI.State.PLT1_State` 中没有对应轴状态字段。`bCommandReceiverReady` 只表示程序已调用，不能证明伺服已使能、线路已接通或泵已初始化。

### 1.1　最常用的操作

下表字段均相对于上面的命令入口。**填完所有参数，最后将请求位置 TRUE 一次**。下次发同一命令前，确认请求位已清零且本次动作已结束。不要用在线强制保持一次性命令。

| 目标 | 先写参数或满足条件 | 最后触发 | 怎样确认 |
|---|---|---|---|
| 使能任一轴 | 普通运行许可有效，回参许可未占用 | `bEnable` | `bEnabled`，准备定位再看 `bReady` |
| Spin 最短路径到 90° | `lrModuloPosition = 90.0`，`nModuloDirection = 2`，`lrVelocity = 30.0` | `bMoveModulo` | 本笔 `bDone AND NOT bBusy AND NOT bError`，核对 `lrActualModuloPosition` |
| Spin 连续反转 | `lrVelocity = -30.0` | `bMoveVelocity` | `bInVelocity`，核对 `lrActualVelocity` 的方向及大小 |
| 磐石泵写 500 RPM | `udiTargetRpm = 500` | `bSetSpeed` | 本笔通信成功，再独立触发读转速 |
| 磐石泵读转速 | 通道空闲 | `bReadSpeedTest` | 本次读成功后取 `udiCommRpm` |
| 度科泵读速度 | 保持 `bEnable = TRUE`，等 `bConnected` | `bReadVelocity` | 本笔成功且 `bVelocityValid`，读取 `udiActualVelocity` |
| 度科泵写速度 | `udiVelocity = 600` 步/s | `bSetVelocity` | 等本笔成功，再读速度核对 |
| 度科泵加 60 µL | `bReady`，`udiVelocity = 600`，`lrTargetVolumeMl = 0.060` | 确认后触发 `bDispense` | 等本笔成功，核对 `udiDispensedSteps` 和 `lrDispensedVolumeMl` |

> **不要把旧的完成位当作新动作成功。** 请求位清零只说明请求被取走或丢弃。提交后先确认本次已受理，例如观察本次 `bBusy` 或 `bSetStart`，再结合完成、错误和实际反馈判断。短动作可能在两次上层采样间完成，详见[第 7 节](#auto)。

### 1.2　引脚和命令的读法

PLT 的手动按钮各有一个命令许可，具体见 [命令与执行许可设计](PLC腔室手自动互锁与命令交接设计记录.md)。在 `POU2ms_Logic.fbPLT1.fbInterlock` 查看逐动作和逐设备许可，在 `fbPLT1.fbError` 查看许可丢失记录。当前外部执行条件为 TRUE 占位。这个约定仅覆盖 PLT 三轴和阴极泵。

- `VAR_INPUT` 传入参数或命令。调用写法为 `参数名 := 变量或表达式`。轴和度科泵会在 FB 内部消费请求，外层如果每扫传入 TRUE，就会反复提出请求。
- `VAR_IN_OUT` 引用真实可写变量。磐石泵会直接清除调用方的命令位，这些引脚不能接常量。`Axis`、`stComm` 等结构也必须引用对应的实例。
- `VAR_OUTPUT` 可在调用处写 `输出名 => 状态变量`，也可在调用后读 `实例名.输出名`。表格中“—”表示声明未显式赋初值。实例引脚的初值与调用层实际传入值分开列出。
- 轴的 `bEnable` 是一次请求。度科泵的 `bEnable` 是持续的 TCP 通信开关。磐石泵使用 `bStart` 和 `bStop` 控制硬线输出。
- `bCommandPermit` 控制新动作的受理，`bExecutePermit` 控制动作能否继续。具体停机行为各设备不同。当前调试工程尚未完成外部互锁接线，软件停止命令不能代替设备安全回路。

**源码入口**

[GVL_HMI](TwinCAT%20Template%20Project/Untitled1/GVLs/GVL_HMI.TcGVL) · [GVL_Task](TwinCAT%20Template%20Project/Untitled1/GVLs/GVL_Task.TcGVL) · [POU2ms_Logic](TwinCAT%20Template%20Project/Untitled1/POUs/Tasks/POU2ms_Logic.TcPOU) · [POU1ms_Motion](TwinCAT%20Template%20Project/Untitled1/POUs/Tasks/POU1ms_Motion.TcPOU) · [POU1ms_Com](TwinCAT%20Template%20Project/Untitled1/POUs/Tasks/POU1ms_Com.TcPOU) · [OutputMapping](TwinCAT%20Template%20Project/Untitled1/POUs/Unit/OutputMapping.TcPOU)

<a id="axis"></a>

## 2　松下轴与安川轴的共同用法

### 2.1　命令和反馈怎么传递

1. `FB_PLT_HostCommand` 对 HMI 请求取上升沿并采样参数。保持的请求会由程序清除，连续两次相同动作之间要让入口采到低电平。
2. `FB_PLT_Manual` 逐条核对 `fbInterlock` 的动作许可，只将获准的请求和参数交给 `GVL_Task.stPLT1LiftAxisExecute`、`stPLT1TiltAxisExecute` 或 `stPLT1SpinAxisExecute`。
3. `POU1ms_Motion.ACT_UnpackAxisCommand` 拆包并清除取到的请求，随后每扫调用轴 FB，最终由 `ACT_PublishAxisState` 发布状态。

每次只提交一条普通命令。先使能，等就绪后再发定位。多条普通脉冲同扫不启动新动作，不锁存请求冲突故障。停止和去使能优先。手动暂停、停止、去使能可在运动中提出；进入自动后通过自动流程或整机停止入口处理。

| 运动方式 | 配套参数 | 何时使用 |
|---|---|---|
| `bMoveAbsolute` | `lrAbsPosition`、正的 `lrVelocity` | 定位到累计坐标上的指定位置 |
| `bMoveRelative` | 有符号 `lrRelaPosition`、正的 `lrVelocity` | 从当前坐标再走一段距离，正负由位移给出 |
| `bMoveModulo` | `lrModuloPosition`、方向、正的 `lrVelocity` | 旋转轴对准某个单圈角度，目标按 NC 模周期给出 |
| `bMoveVelocity` | 有符号 `lrVelocity` | 正值正转、负值反转。改变速度后要再次发请求。停机用 `bHalt` 或 `bStop` |
| `bHalt` / `bStop` | `lrStopDeceleration`、`lrStopJerk` | 前者请求减速暂停，后者优先停止。需要停稳时确认 `bStandstill AND NOT bBusy` |
| `bSetPosition` | `lrSetPosition` | 轴停稳后设 NC 软件坐标。此操作不执行驱动器的原点保存流程 |

位置单位取决于 NC 配置。Spin 按角度配置时，速度单位为 °/s，`RPM × 6 = °/s`，例如 10 RPM 对应 60 °/s。一般定位用正的速度大小，升降轴和倾斜轴应分别核对其 NC 单位。`lrAcceleration`、`lrDeceleration`、`lrJerk` 分别按轴单位/s²、轴单位/s²、轴单位/s³ 给出。

| HMI / AxisCommand 的 `nModuloDirection`（INT） | FB 的 `eModuloDirection`（MC_Direction） | 含义 |
|---|---|---|
| 1（默认），0 和未识别数值也走此分支 | `MC_Positive_Direction` | 正向 |
| 2 | `MC_Shortest_Way` | 最短路径 |
| 3 | `MC_Negative_Direction` | 反向 |
| 4 | `MC_Current_Direction` | 当前方向 |

**连续运动的完成条件**　到速后 FB 会释放命令，轴仍可保持旋转。`bBusy = FALSE` 或 `bReady = TRUE` 都不能说明轴已经停下。待停稳再反转的顺控可先提交 `bHalt`，等停稳且指令释放，再提交负速度。直接在加速途中换向的衔接效果需要现场验证。

### 2.2　新建轴实例时怎样给请求

下段示例展示单个安川实例的最小调用方式，只演示普通使能与停止。用于理解另一台已配置 NC 轴的接线，**不要把第二个实例接到现有 Spin 轴**。`Axis` 从调用方按引用传入。允许信号、操作按钮由外层提供，实际应用还需按设备接入去使能、复位、限位、运动及故障处理。

~~~iecst
VAR_IN_OUT
    Axis : AXIS_REF; // 调用方传入的独立 NC 轴
END_VAR
VAR_INPUT
    bAllowCommand : BOOL; // 外部命令许可
    bAllowExecute : BOOL; // 外部执行许可
    bEnableButton : BOOL; // 外部使能按钮电平
    bStopButton   : BOOL; // 外部停止按钮电平
END_VAR
VAR
    fbAxis       : FB_AxisYaskawa; // 本轴唯一的设备控制实例
    rtEnable     : R_TRIG;         // 把使能按钮变为一次请求
    rtStop       : R_TRIG;         // 把停止按钮变为一次请求
    bAxisEnabled : BOOL;           // 当前 NC 软件使能反馈
    uAxisError   : UDINT;          // 轴汇总错误码
END_VAR
~~~

~~~iecst
// 每扫执行，按钮只产生一拍请求。停止按钮按住时也不受理新的使能。
rtEnable(CLK := bEnableButton);
rtStop(CLK := bStopButton);
fbAxis(
    Axis           := Axis,
    bCommandPermit := bAllowCommand,
    bExecutePermit := bAllowExecute,
    bHomePermit    := FALSE,
    bEnable        := rtEnable.Q AND NOT bStopButton,
    bStop          := rtStop.Q,
    bEnabled       => bAxisEnabled,
    uErrorID       => uAxisError
);
~~~

松下轴的普通命令传参方式相同，实例类型为 `FB_AxisPanasonic`，另需核对第 3 节的过程数据。已经由上层生成单拍的请求无需再次做上升沿检测。

### 2.3　两种轴共用的接口

#### VAR_INPUT · 一次性请求

| 引脚 | 类型 | 显式初值或接法 | 用法与含义 |
|---|---|---|---|
| `bEnable` | `BOOL` | — | 轴使能请求 |
| `bDisable` | `BOOL` | — | 轴去使能请求（最高优先级） |
| `bReset` | `BOOL` | — | 轴故障复位请求 |
| `bHome` | `BOOL` | — | 请求松下内部回参或安川 DD 单圈设零，见品牌专节 |
| `bSetPosition` | `BOOL` | — | NC 软件坐标设定请求 |
| `bMoveAbsolute` | `BOOL` | — | 轴绝对定位请求 |
| `bMoveRelative` | `BOOL` | — | 轴相对定位请求 |
| `bMoveModulo` | `BOOL` | — | 轴模数定位请求（单圈 0~360° 定位） |
| `bMoveVelocity` | `BOOL` | — | 连续速度请求，方向由速度符号决定，两套速度实例交替使用 |
| `bHalt` | `BOOL` | — | 轴暂停减速请求（支持打断定位与速度运行） |
| `bStop` | `BOOL` | — | 轴停止请求（次高优先级） |

#### VAR_INPUT · 运动参数、许可和超时

| 引脚 | 类型 | 显式初值或接法 | 用法与含义 |
|---|---|---|---|
| `lrAbsPosition` | `LREAL` | — | 绝对定位目标位置 |
| `lrRelaPosition` | `LREAL` | — | 相对定位位移量 |
| `lrModuloPosition` | `LREAL` | — | 模数定位目标位置（如 0.0 ~ 360.0 °） |
| `eModuloDirection` | `MC_Direction` | `MC_Positive_Direction` | 模数定位方向（默认正向单向对位） |
| `lrSetPosition` | `LREAL` | — | NC 软件坐标设定目标值 |
| `lrVelocity` | `LREAL` | — | 运动速度（速度模式下支持负值反转） |
| `lrAcceleration` | `LREAL` | — | 加速度（0 沿用 NC 默认动态参数） |
| `lrDeceleration` | `LREAL` | — | 减速度（0 沿用 NC 默认动态参数） |
| `lrJerk` | `LREAL` | — | 加加速度（0 沿用 NC 默认动态参数） |
| `bCommandPermit` | `BOOL` | `TRUE` | 普通命令许可，包含 Halt。去使能、停止、复位豁免 |
| `bExecutePermit` | `BOOL` | `TRUE` | 撤销时清使能请求、收尾普通运动、取消回参或设零。恢复许可后需重新使能 |
| `bEnablePositive` | `BOOL` | `TRUE` | 正向进给使能许可 |
| `bEnableNegative` | `BOOL` | `TRUE` | 反向进给使能许可 |
| `bHomePermit` | `BOOL` | `FALSE` | 回参／设零期间保持，TRUE 时阻止新的普通使能 |
| `lrOverride` | `LREAL` | `100.0` | 轴速度倍率 (0.0 ~ 100.0 %) |
| `lrStandstillVelocityTolerance` | `LREAL` | `0.01` | 实际速度停稳容差，单位为轴单位/s |
| `lrStopDeceleration` | `LREAL` | `0.0` | Stop/Halt 减速度，0 沿用 NC 默认动态 |
| `lrStopJerk` | `LREAL` | `0.0` | Stop/Halt 加加速度，0 沿用 NC 默认动态 |
| `tHomeTimeout` | `TIME` | `T#30S` | 本次回参／设零总时限 |
| `tHomeAbortTimeout` | `TIME` | `T#5S` | 异常退出等待时限。设为 0 会关闭这项超时保护，安川仍需等在途请求释放 |

#### VAR_IN_OUT · 轴引用

| 引脚 | 类型 | 显式初值或接法 | 用法与含义 |
|---|---|---|---|
| `Axis` | `AXIS_REF` | `必须引用` | NC 轴引用 |

#### VAR_OUTPUT · 实时反馈与动作结果

| 引脚 | 类型 | 显式初值或接法 | 用法与含义 |
|---|---|---|---|
| `bReady` | `BOOL` | — | 已使能、反馈有效、许可有效、无锁存故障、无指令在忙。松下另要求处于普通模式 |
| `bEnabled` | `BOOL` | — | NC 软件使能反馈 |
| `bInMoving` | `BOOL` | — | 反馈有效，且 NC 报运动中或实际速度超出停稳容差 |
| `bStandstill` | `BOOL` | — | 反馈有效、实际速度在容差内，NC 报静止且无在途或缓冲任务 |
| `bBusy` | `BOOL` | — | 轴指令正在执行或等待释放 |
| `bDone` | `BOOL` | — | 最近动作成功并已释放。使能、去使能、速度到速应看各自状态 |
| `bInVelocity` | `BOOL` | — | 连续速度运行已到速 |
| `bError` | `BOOL` | — | 轴指令、回参或硬件故障锁存 |
| `uErrorID` | `UDINT` | — | 汇总错误编号（回参/MC/NC，按优先级覆盖） |
| `uDriveErrorCode` | `UINT` | — | 松下取 603Fh 映射值，安川固定为 0。安川故障查看 `uErrorID` |
| `lrActualPosition` | `LREAL` | — | NC 反馈的累计实际位置 |
| `lrActualModuloPosition` | `LREAL` | — | NC 反馈的单圈模数实际位置（ModuloActPos） |
| `lrActualVelocity` | `LREAL` | — | NC 反馈的实际速度 |
| `lrActualAcceleration` | `LREAL` | — | NC 反馈的实际加速度 |
| `bCanHome` | `BOOL` | — | 当前具备回参／设零前置条件，含回参许可 |
| `bHomeBusy` | `BOOL` | — | 回参／设零或异常退出交接正在进行 |
| `bHomeDone` | `BOOL` | — | 本次回参或设零流程已成功结束，仍需等通用指令收尾 |
| `bHomeAborted` | `BOOL` | — | 本次回参／设零被取消或许可撤销 |
| `uHomeErrorID` | `UDINT` | — | 回参／设零诊断码，可能为原始 NC 或 SDO 错误号 |

三轴通过 `AxisState` 发布 `bError` 和 `uErrorID`。手动动作未获许可或多条普通命令被丢弃时，不额外锁存请求错误。执行许可丢失记录单独查看 `fbPLT1.fbError`。

### 2.4　回参、设零与错误复位

- 通常先按工艺要求停车，确认停稳，再去使能。回参／设零需要 NC 反馈有效、轴无故障、使能请求已撤销、其他运动块已释放，并持续保持相应许可。`bHome` 与 `bSetPosition` 分次使用。
- 当前三根轴采用 `bHomePermit := 实例.bHome OR 实例.bHomeBusy` 的临时接法。空闲时 `bCanHome` 通常为 FALSE，若顺控坚持等它为 TRUE 才发 `bHome`，会相互等待。第 3、4 节摘录了现有调试接线。后续接入独立许可时，先建立回参许可，任务完成或退出后释放，普通使能才能恢复。
- 观察本次 `bHomeBusy` 和 `bHomeDone`，结合 `NOT bBusy`、`NOT bHomeAborted`、`uHomeErrorID = 0` 判断收尾。`bHomeDone` 和通用 `bDone` 的发布时间可能不同。
- 轴故障会清除内部使能请求。记录故障码，排除故障后单独发 `bReset`，确认故障清除，再单独发 `bEnable`。设零进行中发复位可能先引起取消，应等待退出并重新确认状态。

[AxisCommand](TwinCAT%20Template%20Project/Untitled1/DUTs/Axis/AxisCommand.TcDUT) · [AxisState](TwinCAT%20Template%20Project/Untitled1/DUTs/Axis/AxisState.TcDUT) · [FB_PLT_HostCommand](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_HostCommand.TcPOU) · [FB_PLT_Manual](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_Manual.TcPOU) · [POU1ms_Motion](TwinCAT%20Template%20Project/Untitled1/POUs/Tasks/POU1ms_Motion.TcPOU)

<a id="panasonic"></a>

## 3　FB_AxisPanasonic · 升降轴、倾斜轴

**实际调用**　Motion 任务先把命令写入各实例，再调用以下两段。实例跨周期保持，不能每扫重新创建。

~~~iecst
fbPLT1LiftAxis(
    Axis := GVL_IO.PLT1_Lift,
    bExecutePermit := GVL_Task.bPLT1LiftAxisExecutePermit,
    bHomePermit := fbPLT1LiftAxis.bHome OR fbPLT1LiftAxis.bHomeBusy
);

fbPLT1TiltAxis(
    Axis := GVL_IO.PLT1_Tilt,
    bExecutePermit := GVL_Task.bPLT1TiltAxisExecutePermit,
    bHomePermit := fbPLT1TiltAxis.bHome OR fbPLT1TiltAxis.bHomeBusy
);
~~~

### 3.1　松下专用 VAR_INPUT

| 引脚 | 类型 | 显式初值或接法 | 用法与含义 |
|---|---|---|---|
| `siNormalDriveMode` | `SINT` | `8` | 普通运行时的 CiA402 工作模式（8 = CSP） |
| `siHomeMethod` | `SINT` | `35` | 驱动器 6098h 回参方式，当前使用 35，其他方式先核对驱动器 |

### 3.2　松下专用过程数据

下表为 FB 内部 `AT` 变量，在 TwinCAT I/O 映射中核对。它们不出现在普通 FB 调用参数中。下表只说明源码需要的信号，不代表现场已经完成链接。

| 变量 | 类型与方向 | 来源或用途 |
|---|---|---|
| `AmsNetId` | `AmsNetId`，%I | EtherCAT 主站 InfoData，用于 CoE 寻址 |
| `Port` | `UINT`，%I | 驱动器从站 InfoData 的端口，回参要求非零 |
| `DriveStatusword` | `UINT`，%I | 驱动器 `6041h` 状态字 |
| `DriveModeDisplay` | `SINT`，%I | 驱动器 `6061h` 模式反馈 |
| `DriveErrorCode` | `UINT`，%I | 可选 `603Fh` 报警码 |
| `nCtrl1`、`nCtrl2` | 各 `USINT`，%I | NC 控制字低、高字节 |
| `Controlword` | `UINT`，%Q | 向驱动器输出 `6040h` 控制字 |
| `ModesOfOperation` | `SINT`，%Q | 向驱动器输出 `6060h` 模式 |

普通运行时块内拼接 NC 控制字。回参时读取／按需写入 `6098h`，切换到模式 6，执行回参并恢复普通模式。单笔参数读写超时 200 ms，回读不一致会间隔约 20 ms 再查，受总超时限制。使用前须确认驱动器支持对应回参方式。

**示例**　Lift 已使能且就绪，若该轴单位为 mm，需要相对移动 +5 mm，可先填写 `lrRelaPosition = 5.0`、`lrVelocity = 2.0`，再触发 `bMoveRelative`。等本笔完成并核对实际位置。反向相对位移仅改变位移符号。

[FB_AxisPanasonic](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_AxisPanasonic.TcPOU)

<a id="yaskawa"></a>

## 4　FB_AxisYaskawa · PLT1 Spin

**实际调用**　普通运动通过 `AXIS_REF` 和 NC 控制，驱动器控制字与模式 PDO 由 NC 管理。本块不需要复制松下的控制字中转接法。

~~~iecst
fbPLT1SpinAxis(
    Axis := GVL_IO.PLT1_Spin,
    bExecutePermit := GVL_Task.bPLT1SpinAxisExecutePermit,
    diRotaryEncoderRange := 1048576, // DD 单圈计数，设零前按驱动器 6064 实际单位核对
    bHomePermit := fbPLT1SpinAxis.bHome OR fbPLT1SpinAxis.bHomeBusy
);
~~~

### 4.1　安川专用 VAR_INPUT

| 引脚 | 类型 | 显式初值或接法 | 用法与含义 |
|---|---|---|---|
| `tHomeSdoTimeout` | `TIME` | `T#3S` | 单笔 SDO 读写超时（需覆盖 1010:01 EEPROM 固化耗时） |
| `diRotaryEncoderRange` | `DINT` | `1048576` | 每机械圈对应的 6064 计数，按实际驱动器配置 |
| `bWritePositionOption` | `BOOL` | `FALSE` | 设零时是否顺带写入 60F2 定位选项 |
| `uPositionOptionCode` | `UINT` | `16#00C0` | 仅在允许写入时用于 60F2h。普通模定位方向由运动命令选择 |

### 4.2　Spin 如何选择坐标

| 需要做的事 | 选用方法 | 重点观察 |
|---|---|---|
| 转到工位角度 | `bMoveModulo` | `lrActualModuloPosition`，同时核对方向和模周期 |
| 按固定转速旋转 | `bMoveVelocity` | `bInVelocity`、`lrActualVelocity` |
| 改 NC 软件坐标 | `bSetPosition` | `lrActualPosition` 与 `lrActualModuloPosition` |
| 维修时将 DD 单圈当前位置设为原点 | `bHome` | `bHomeBusy`、`bHomeDone`、`uHomeErrorID` 及实际模位置 |

`bHome` 调用内部 `FB_YaskawaHomeCoE`。它经 `MC_ReadDriveAddress` 获取地址，检查 `(6041h AND 004Fh) = 0040h`，清除旧 `607Ch`，经 `2700h` 应用，读 `6064h` 计算单圈补数，再写入并回读 `607Ch`，通过 `1010h:01` 请求保存。`diRotaryEncoderRange` 要填驱动器对 PLC 呈现的每机械圈计数，不能仅根据编码器标称位数确定。

> 该操作会更改驱动器参数。当前没有自动回滚旧偏移的逻辑。设零流程完成后仍要核对实际模位置，掉电保持需单独验证。累计位置可能含整圈数。普通工位定位无需反复执行 `bHome`。

[FB_AxisYaskawa](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_AxisYaskawa.TcPOU) · [FB_YaskawaHomeCoE](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_YaskawaHomeCoE.TcPOU)

<a id="panshi"></a>

## 5　FB_PanShiPump · 磐石泵

**先分清两条控制路径。** 启动、停止、复位走硬线。写转速、写流量百分比、读转速走 Modbus。写入转速成功不会自动拉高启动 DO，`bDone` 也不能证明电机已转到设定速度。

### 5.1　从 PLT 发一笔命令

| 操作 | 写 `GVL_HMI.stPLT1Command.stPump` 的字段 | 结果及确认方式 |
|---|---|---|
| 设定转速 | `udiTargetRpm = 500`，再置 `bSetSpeed` | FC16 写 `16#0004` 起两个寄存器，500 对应 `0000 01F4` |
| 设定流量 | `lrTargetFlow = 12.5`，再置 `bSetFlow` | 按 12.5% 处理，乘 10 后写 125。FC16 写 `16#000C` 起两个寄存器，数据 `0000 007D` |
| 读取转速 | 置 `bReadSpeedTest` | FC04 读 `16#0000` 起两个输入寄存器，成功后更新 `udiCommRpm` |
| 启动 | 命令接收就绪、两类许可有效、常闭输入正常且 `bResetOut = FALSE` 时置 `bStart` | `bRunEnableOut` 保持 TRUE，实际运行需独立反馈 |
| 停止 | 置 `bStop` | 当扫撤销 `bRunEnableOut`。撤回尚未受理的写请求，已受理的通信继续收尾 |
| 复位 | 确认 `bRunEnableOut` 和 `bResetOut` 均为 FALSE 后，单独置 `bReset` | `bResetOut` 输出约 1 s 脉冲，并清通信诊断。常闭输入仍异常时总故障仍在 |

**PLT 手动操作顺序**　运行使能有效时按复位，请求会被丢弃。先发停止，看到 `bRunEnableOut = FALSE` 后再按复位。该输出只表示运行使能已撤销，泵的实际转速需另看反馈。复位脉冲结束后如需运行，重新发启动。

同扫收到多条硬线命令时，`FB_PLT_Manual` 按**停止 > 复位 > 启动**的顺序只转发一条获准的命令。该规则由 PLT 的 `Interlock` 和 `Manual` 实现。直接调用 `FB_PanShiPump` 时，调用方须自行协调运行与复位。

寄存器采用零基地址，高字在前。模拟返回 500 RPM 时，在 FC04 的输入寄存器区将地址 0 写 `16#0000`、地址 1 写 `16#01F4`。如软件使用 3xxxx 编号，先确认地址基址。写流量范围为 0～100%，转速上限应由上层按实际泵型号限制。

**现场接线提示**　当前 `POU2ms_Logic` 调用 `fbPLT1` 时未传入硬线故障和实测值，`OutputMapping` 也未将启动／复位接到实际 DO。未赋值的 `bFaultInputNC` 默认为 FALSE，会报 `16#E1100010`。此时仍可能完成 Modbus 读写。通信测试看本笔 `bDone`、`uCommErrorID`、`udiCommRpm`，实际运行另外检查硬线故障、输出和真实反馈。

### 5.2　现有调用关系

Logic 任务内，`FB_PLT_Manual` 先产生 `stPumpExecute`。随后 `FB_PLT_ComponentControl` 如下调用泵，`stPumpChannel` 对应 `GVL_Task.aModbusGateway1[1]`。以下变量来自现有调用方。

~~~iecst
fbCathodePump(
    bFaultInputNC    := bPumpFaultInputNC,
    udiActualRpmIn   := udiPumpActualRpmIn,
    lrActualFlowIn   := lrPumpActualFlowIn,
    bCommandPermit   := bPumpCommandPermit,
    bExecutePermit   := bPumpExecutePermit,
    tSetStartTimeout := tPumpSetStartTimeout,
    stComm           := stPumpChannel,
    bStart           := stPumpExecute.bStart,
    bStop            := stPumpExecute.bStop,
    bReset           := stPumpExecute.bReset,
    bSetSpeed        := stPumpExecute.bSetSpeed,
    udiTargetRpm     := stPumpExecute.udiTargetRpm,
    bSetFlow         := stPumpExecute.bSetFlow,
    lrTargetFlow     := stPumpExecute.lrTargetFlow,
    bReadSpeedTest   := stPumpExecute.bReadSpeedTest,
    bRunEnableOut    => stPumpState.bRunEnableOut,
    bResetOut        => stPumpState.bResetOut,
    bBusy            => stPumpState.bBusy,
    bDone            => stPumpState.bDone,
    bError           => stPumpState.bError,
    uErrorID         => stPumpState.uErrorID,
    udiCommRpm       => stPumpState.udiCommRpm,
    bSetStartTimeout => stPumpState.bSetStartTimeout,
    uCommErrorID     => stPumpState.uCommErrorID
);

stPumpState.udiActualRpm := udiPumpActualRpmIn;
stPumpState.lrActualFlow := lrPumpActualFlowIn;
stPumpState.bCommandReceiverReady := TRUE;
~~~

Com 任务每扫调用一次网关，内部由 8 个 `FB_ModbusChannel` 分别处理 8 个物理串口。当前网关 IP 为 `192.168.3.201`，第 1 路端口 5001、站号 1。其他通道端口和站号分别由数组指定。每个通道只分配给一个设备。

~~~iecst
fbConverter(
    sIPAddr         := sModbusGatewayIP,
    aChannelTCPPort := aModbusTCPPort,
    aChannelUnitID  := aModbusUnitID,
    aChannel        := GVL_Task.aModbusGateway1
);
~~~

**一笔通信的交接顺序**

1. Logic 锁存本笔功能、写入值和超时。只在取得锁后填写 `stComm`，最后置 `SetStart`。
2. Com 在锁内复核，接收后置 `Busy` 并清 `SetStart`。通道收走请求后，Logic 的交接超时结束。
3. Com 完成后写 `Done`、`Error`、`ErrorID` 和有效读数据，再清 `Busy`。设备 FB 读取结果并发布。
4. 手动路径取锁与等待受理共用 100 ms。超时撤销尚未受理的请求，Logic 不自动重发。单次 Modbus 调用超时为 1 s，可重试错误最多再试 2 次，不增加退避。交接时限不覆盖整个通信过程。

停止或撤销许可时，Logic 取锁后撤回尚未被 Com 取走的写请求。已经受理的事务继续收尾。忙时和上一笔收尾当扫到达的普通新通信请求会被丢弃。同扫多个通信请求不会启动新的通信事务。PLT 手动入口受理 `bStop` 时，同扫不转发串口请求。启动、复位与串口命令分开处理，建议分次发送。

### 5.3　接口定义

#### VAR_INPUT · 许可、硬线和交接时限

| 引脚 | 类型 | 显式初值或接法 | 用法与含义 |
|---|---|---|---|
| `bCommandPermit` | `BOOL` | `TRUE` | 允许新的启动、设速、设流量。停止、复位、读转速豁免 |
| `bExecutePermit` | `BOOL` | `TRUE` | 撤销时拉低运行输出，未发布的写请求取消，已提交通信继续收尾 |
| `bFaultInputNC` | `BOOL` | — | 常闭故障输入，TRUE 表示正常，FALSE 表示故障或断线 |
| `udiActualRpmIn` | `UDINT` | — | 外部已换算的泵当前实际转速（RPM，如 0..5V -> 0..10000 rpm，保留供后续扩展） |
| `lrActualFlowIn` | `LREAL` | — | 外部流量计当前实际流量工程量（保留供后续扩展，泵模拟量反馈直接走外部映射） |
| `tSetStartTimeout` | `TIME` | — | 本次命令等待 Com 受理的时限，手动给 100 ms，0 表示由上层自行管理 |

#### VAR_IN_OUT · 通道、一次性请求及配套参数

| 引脚 | 类型 | 显式初值或接法 | 用法与含义 |
|---|---|---|---|
| `stComm` | `ST_ModbusChannel` | `变量引用` | 本设备独占的物理串口请求与应答区 |
| `bStart` | `BOOL` | `变量引用` | 硬线启动/使能一次性请求 |
| `bStop` | `BOOL` | `变量引用` | 硬线停止/去使能一次性请求 |
| `bReset` | `BOOL` | `变量引用` | 硬线复位脉冲及通信错误复位请求 |
| `bSetSpeed` | `BOOL` | `变量引用` | 写目标转速并切换至转速模式 |
| `udiTargetRpm` | `UDINT` | `变量引用` | 目标转速给定值（RPM） |
| `bSetFlow` | `BOOL` | `变量引用` | 写目标流量并切换至 PID 模式 |
| `lrTargetFlow` | `LREAL` | `变量引用` | 目标流量百分比（0.0..100.0） |
| `bReadSpeedTest` | `BOOL` | `变量引用` | 按需读取一次实际转速 |

#### VAR_OUTPUT · 硬线与通信反馈

| 引脚 | 类型 | 显式初值或接法 | 用法与含义 |
|---|---|---|---|
| `bRunEnableOut` | `BOOL` | — | 硬线运行输出，TRUE 保持运行使能，FALSE 撤销运行使能 |
| `bResetOut` | `BOOL` | — | 泵故障复位硬线 DO 输出（高电平脉冲，保持 1 s） |
| `bBusy` | `BOOL` | — | 通信请求正在等待交接、执行或重试，不表示泵正在转动 |
| `bDone` | `BOOL` | — | 最近一次 RS485 请求成功。硬线启停和复位不以此判定 |
| `bError` | `BOOL` | — | 硬线故障或最近一次通信/请求报错汇总（硬线故障优先级最高） |
| `uErrorID` | `UDINT` | — | 汇总错误码（正常时为 0，硬线故障固定报 cErrPumpHardFault） |
| `udiCommRpm` | `UDINT` | — | 最近一次 RS485 读转速通讯测试返回的实际转速（RPM） |
| `bSetStartTimeout` | `BOOL` | — | 本次取锁或等待 Com 接收超时，独立于硬线故障 |
| `uCommErrorID` | `UDINT` | — | 最近一次通信或请求错误码，复位或新请求时清零 |

`udiActualRpmIn` 和 `lrActualFlowIn` 由组件层另行发布为 `PumpState.udiActualRpm` 和 `lrActualFlow`。总线读数 `udiCommRpm` 在读失败时仍可保留上次成功值，不要单凭数值变化判断本次读取成功。

[FB_PanShiPump](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_PanShiPump.TcPOU) · [FB_PLT_ComponentControl](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_ComponentControl.TcPOU) · [PumpCommand](TwinCAT%20Template%20Project/Untitled1/DUTs/Command/PumpCommand.TcDUT) · [PumpState](TwinCAT%20Template%20Project/Untitled1/DUTs/DeviceState/PumpState.TcDUT) · [ST_ModbusChannel](TwinCAT%20Template%20Project/Untitled1/DUTs/Modbus/ST_ModbusChannel.TcDUT) · [FB_ModbusTcpRtuConverter](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_ModbusTcpRtuConverter.TcPOU) · [FB_ModbusChannel](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_ModbusChannel.TcPOU)

<a id="duke"></a>

## 6　FB_DuKePump · 度科注射泵

三台泵只走 TCP 透传自由协议，无硬线启停。`bEnable` 必须保持 TRUE 才维持通信。空闲时没有周期查询，`bConnected` 仅表示本地 TCP 连接状态，`bCommValid` 反映此前是否收到过有效应答，两者都不能单独证明此刻泵空闲。

### 6.1　从连接到完成一次加液

| 顺序 | 在 `GVL_HMI.aDuKePumpCommand[1]` 操作 | 命令正文与正常结果 |
|---|---|---|
| 1 | 持续写 `bEnable = TRUE` | 等 `bEnabled`、`bConnected`，此时可以测试读写速度 |
| 2 | 单独触发 `bReadVelocity` | `?2` 读取速度，查看 `bVelocityValid` 和 `udiActualVelocity` |
| 3 | 写 `udiVelocity = 600`，触发 `bSetVelocity` | `Q` 查空闲，随后 `V600R` 写速度。成功后需另发 `?2` 读回 |
| 4 | 确认设备允许回原，触发 `bInit` | `Q` 预查 → `Z1R` 初始化 → 间隔查询 `Q`，直至空闲。等 `bInitialized AND bReady` |
| 5 | 写 `lrTargetVolumeMl = 0.060`、`udiVelocity = 600`，确认后触发 `bDispense` | `Q` 查空闲 → `?` 查柱塞位置 → `V600IA1440OA0R` → `Q` 查完成 |
| 6 | 等本笔正常结束 | `bDone AND NOT bBusy AND NOT bError AND NOT bDispenseAborted`，再核对已完成步数和体积 |

第 2、3 步可独立用于测试。加液命令自身携带速度，不必每次先单独设速。若动作速度写 0，使用 `udiDefaultVelocity`，不会自动沿用上次单独写给泵的速度。

| 其他操作 | FB 请求 | 协议含义 |
|---|---|---|
| 中止 | `bStop` | 发送 `T`，等待应答，清初始化和位置有效状态。再次加液前需重新初始化 |
| 清本地故障 | `bReset` | 空闲时清 PLC 业务故障及中止标志，不发送回原命令。通信错误要靠有效应答或关闭通信清除 |
| 手动切阀 | `bValveInput` / `bValveOutput` | `IR` 切入口，`OR` 切出口。需已初始化 |
| 手动柱塞定位 | `bMoveAbsolute` | `V<速度>A<绝对步数>R`，完成后用 `?` 读位置。该命令不切阀，执行前先确认阀位及流路 |

**普通三通阀**　`V600IA1440OA0R` 中，`V600` 指定速度，`I` 切入口，`A1440` 移动到吸液位置，`O` 切出口，`A0` 将柱塞送回零步排液，`R` 执行。当前组合指令末尾未再发 `I`。柱塞回零和阀位切换是两项操作，下一行程由开头的 `I` 切回入口。

> `bStop` 是协议中止。`bEnable = FALSE` 会关闭连接，无法保证远端已停止。断线、超时或中止后，不要根据 PLC 已登记的体积自动补液。需要核实已排出的实际液量、柱塞位置及阀位。失联期间无法依赖 TCP 确认动作状态。

### 6.2　工程通道配置与体积换算

| 通道 | 网关 IP | TCP 端口 | OEM 地址字节 | 实例 |
|---|---|---:|---|---|
| 1 | 192.168.3.202 | 5001 | `16#31`，字符 1 | `fbDosingPump1` |
| 2 | 192.168.3.202 | 5002 | `16#32`，字符 2 | `fbDosingPump2` |
| 3 | 192.168.3.202 | 5003 | `16#33`，字符 3 | `fbDosingPump3` |

三路共用 `FB_DuKeChannel` 中的临时标定。裸 FB 声明中的 `5000` 步和 `1.0` 步/mL 在现有工程被覆盖。连接真泵前，核对每台泵的实际量筒、步数模式、拨码和初始化力度。

| 换算项 | 当前值或计算 |
|---|---|
| 测试量筒 | 250 µL，即 0.250 mL |
| 满行程 | 6000 步 |
| 初始化力度 | `byInitForce = 1`，生成 `Z1R` |
| 换算系数 | 6000 ÷ 0.250 = 24000 步/mL，即 24 步/µL |
| 60 µL | HMI 输入 60，直接写 PLC 时用 0.060 mL，结果为 1440 步 |
| 300 µL | 0.300 mL 对应 7200 步，定量加液拆为 6000 + 1200 步两轮。手动绝对移动不能超过单行程 |

定量加液在每轮动作确认空闲后才累加已完成量。手动绝对位置明确写 0 可以回柱塞零位。非零正值若换算不足半步会被拒绝。无效浮点数、超行程、速度越界也会被拒绝。

### 6.3　Logic 和 Com 怎样调用

Logic 中 `FB_DuKeManual` 负责取走请求、交接、超时及组合状态。`i` 使用 1～3，当前程序以 `_nChannel` 循环。

~~~iecst
FOR _nChannel := 1 TO 3 DO
    aDuKeManual[_nChannel](
        stHost     := GVL_HMI.aDuKePumpCommand[_nChannel],
        stChannel  := GVL_Task.aDuKePumpExecute[_nChannel],
        stFeedback := GVL_Task.aDuKePumpState[_nChannel],
        stState    => aDuKeState[_nChannel]
    );
END_FOR;
~~~

Com 以第 1 路为例。`FB_DuKeChannel` 内部已经调用设备实例，不需要再调用一次 `fbDosingPump1()`。

~~~iecst
aDosingChannel[1](
    sIPAddr   := sDosingGatewayIP,
    nPort     := aDosingPumpPort[1],
    byAddress := aDosingPumpAddr[1],
    fbPump    := fbDosingPump1,
    stChannel := GVL_Task.aDuKePumpExecute[1],
    stResult  := GVL_Task.aDuKePumpState[1],
    bEnable   => aDosingPumpEnable[1]
);
~~~

下段为 `FB_DuKeChannel` 内部实际传参。`_stPulse` 每扫先清空，受理时才装入本笔命令，`bEnable` 则一直保持。

~~~iecst
fbPump(
    bEnable           := bEnable,
    sIPAddr           := sIPAddr,
    nPort             := nPort,
    byAddress         := byAddress,
    udiMaxSteps       := cStrokeSteps,
    lrStepsPerMl      := UDINT_TO_LREAL(cStrokeSteps) * 1000.0 / cSyringeUl,
    byInitForce       := cInitForce,
    nMaxRetries       := 2,
    bInit             := _stPulse.bInit,
    bDispense         := _stPulse.bDispense,
    bStop             := _stPulse.bStop,
    bReset            := _stPulse.bReset,
    bValveInput       := _stPulse.bValveInput,
    bValveOutput      := _stPulse.bValveOutput,
    bMoveAbsolute     := _stPulse.bMoveAbsolute,
    bReadVelocity     := _stPulse.bReadVelocity,
    bSetVelocity      := _stPulse.bSetVelocity,
    lrTargetVolumeMl  := _stPulse.lrTargetVolumeMl,
    udiVelocity       := _stPulse.udiVelocity
);
~~~

当前通道没有传入两类许可，设备 FB 使用默认 TRUE。直接操作结构时，读速度不要求初始化，写速度在执行前会查询泵是否空闲。当前测试页提供通信开关、速度读写、初始化、加液及停止。复位、单独切阀和柱塞绝对移动可从 PLC 命令结构提出，测试页没有这些按钮。

### 6.4　接口定义

#### VAR_INPUT · 连接、许可及量筒设置

| 引脚 | 类型 | 显式初值或接法 | 用法与含义 |
|---|---|---|---|
| `bCommandPermit` | `BOOL` | `TRUE` | 新主动命令许可。停止、复位和读速度可不依赖此许可 |
| `bExecutePermit` | `BOOL` | `TRUE` | 撤销时取消未发送的普通动作。在线且忙或已初始化时推进 T 停止，恢复后不自动续跑 |
| `bEnable` | `BOOL` | — | 本泵通信总使能（FALSE 断开 TCP） |
| `sSrvNetId` | `T_AmsNetId` | `''` | 本地 TwinCAT TCP/IP Server NetID（留空为本机） |
| `sIPAddr` | `T_IPv4Addr` | `'192.168.3.202'` | 度科泵专用网关 IPv4 地址 |
| `nPort` | `UDINT` | `5001` | 网关 TCP 透传端口号（通道 1..3 对应 5001..5003） |
| `byAddress` | `BYTE` | `16#31` | OEM 协议地址字节（31h='1'对应拨码0，32h='2'对应拨码1，33h='3'对应拨码2） |
| `udiMaxSteps` | `UDINT` | `5000` | 满行程步数（默认 5000，SP60-1A 标准模式硬上限 6000） |
| `lrStepsPerMl` | `LREAL` | `1.0` | 体积换算系数，单位步/mL。当前通道传入 24000 |
| `byInitForce` | `BYTE` | `0` | 初始化指令的力度参数。当前通道传入 1，需按量筒核定 |
| `udiDefaultVelocity` | `UDINT` | `800` | 默认运行速度（步/秒，手册默认 800，范围 1..6000） |
| `bUseCustomDeadVol` | `BOOL` | `FALSE` | 初始化前是否下发自定义死区体积 k<n>（FALSE 用泵默认 150） |
| `udiDeadVolumeSteps` | `UDINT` | `150` | 自定义死区体积步数（标准模式 0..255） |
| `bUseCustomBacklash` | `BOOL` | `FALSE` | 初始化后是否下发自定义回退步数 K<n>（FALSE 用泵默认 50） |
| `udiBacklashSteps` | `UDINT` | `50` | 自定义回退步数（标准模式 0..62） |
| `udiSettleDelayMs` | `UDINT` | `0` | 吸液后切阀前稳液延时（ms，0不插入，5..30000插入 `M<ms>` 防气泡） |

#### VAR_INPUT · 定时、请求与本笔参数

| 引脚 | 类型 | 显式初值或接法 | 用法与含义 |
|---|---|---|---|
| `tPollInterval` | `TIME` | `T#200MS` | 仅在已下发动作期间检查完成情况的间隔 |
| `tResponseTimeout` | `TIME` | `T#500MS` | 单帧 OEM 应答超时时间 |
| `nMaxRetries` | `UINT` | `2` | 应答超时的最大重发次数，重发置 REP 位。停止或撤许可会阻止旧动作重发 |
| `tActionTimeout` | `TIME` | `T#120S` | 动作基础时限。手动绝对移动及单轮加液可按距离与速度延长 |
| `bInit` | `BOOL` | — | 初始化/回零请求（Z<力>R 或 k<死区>Z<力>R） |
| `bDispense` | `BOOL` | — | 定量加液请求（按 lrTargetVolumeMl 自动抽排，超满行程自动拆分） |
| `bStop` | `BOOL` | — | 通信中止请求，发送 T，停止后重新初始化 |
| `bReset` | `BOOL` | — | 空闲时清 PLC 故障和中止记录，当前手动入口需先使能通信 |
| `bValveInput` | `BOOL` | — | 换向阀切至输入口（IR） |
| `bValveOutput` | `BOOL` | — | 换向阀切至输出口（OR） |
| `bMoveAbsolute` | `BOOL` | — | 柱塞移动到目标体积对应绝对位置（V<速>A<步>R） |
| `lrTargetVolumeMl` | `LREAL` | — | 目标体积（mL），用于定量加液总量或手动绝对位置 |
| `udiVelocity` | `UDINT` | — | 本次动作速度（步/秒，为 0 时使用 udiDefaultVelocity） |
| `bReadVelocity` | `BOOL` | — | 单次读取运行速度（?2） |
| `bSetVelocity` | `BOOL` | — | 单独写入运行速度（V<速度>R），不移动柱塞 |

#### VAR_OUTPUT · 通信和动作状态

| 引脚 | 类型 | 显式初值或接法 | 用法与含义 |
|---|---|---|---|
| `bCommandReceiverReady` | `BOOL` | — | 本块已完成扫描，不能用来代替连接或初始化判断 |
| `bConnected` | `BOOL` | — | TCP 透传链路已连接 |
| `bCommValid` | `BOOL` | — | 本次连接已有有效应答，最近一次通信未失败 |
| `bCommError` | `BOOL` | — | 最近通信失败。有效应答或主动关闭通信可清零，单独复位不会清除 |
| `uCommErrorID` | `UDINT` | — | 最近非零通信错误码（正常时为 0） |
| `bInitialized` | `BOOL` | — | 泵已完成初始化（上电、断线、过载/初始化错或 T 中止后清零） |
| `bReady` | `BOOL` | — | 在线、通信有效、已初始化、柱塞零位有效、空闲且无故障，供加液前判断 |
| `bBusy` | `BOOL` | — | 初始化、定量、手动动作、速度读写或停止正在执行 |
| `bDone` | `BOOL` | — | 最近一次业务命令成功完成，遇新动作或断连会清除 |
| `bDispenseAborted` | `BOOL` | — | 加液执行中途发生故障、停止、断线或撤许可等中止。下一笔加液受理或空闲复位时清除 |
| `bError` | `BOOL` | — | 业务失败、中止或泵本体故障。结合 `uErrorID` 查因 |
| `uErrorID` | `UDINT` | — | 业务或泵本体错误码（正常时为 0） |
| `bFault` | `BOOL` | — | 泵本体报告非零错误码 |
| `byPumpErrorCode` | `BYTE` | — | 泵状态字低 4 位原始错误码（0..15） |
| `byLastStatusByte` | `BYTE` | — | 最近一次应答的原始状态字节（40h..4Fh 忙 / 60h..6Fh 闲） |
| `bPumpIdle` | `BOOL` | — | 最近一次状态查询解析的空闲位，不代表持续采样 |

#### VAR_OUTPUT · 位置、加液进度及调试信息

| 引脚 | 类型 | 显式初值或接法 | 用法与含义 |
|---|---|---|---|
| `udiActualSteps` | `UDINT` | — | 最近一次已确认的柱塞步数，初始化或完整吸排成功后置 0，非实时采样 |
| `lrActualVolumeMl` | `LREAL` | — | 当前柱塞位置折算体积（mL） |
| `lrTargetVolumeMlOut` | `LREAL` | — | 本次/最近一次定量加液锁存目标总体积（mL） |
| `lrDispensedVolumeMl` | `LREAL` | — | 本次/最近一次定量加液已确认完成的加液体积（mL，途中断线不计入未完成行程） |
| `udiTargetTotalSteps` | `UDINT` | — | 本次定量加液目标总步数 |
| `udiDispensedSteps` | `UDINT` | — | 本次定量加液已确认完成的步数 |
| `udiCurrentStrokeIndex` | `UDINT` | — | 当前正在执行第几轮行程（从 1 起，空闲为 0） |
| `udiTotalStrokeCount` | `UDINT` | — | 本次定量加液拆分的总行程轮数 |
| `nActiveStep` | `INT` | — | 主业务状态机步号 |
| `nTxStep` | `INT` | — | OEM 帧事务状态机步号 |
| `sLastCmdAscii` | `STRING(80)` | — | 最近一次发送的 ASCII 指令正文（不含头尾校验） |
| `sLastRespData` | `STRING(40)` | — | 最近一次有效应答的 ASCII 数据正文 |
| `nRetryCount` | `UINT` | — | 当前或最近一帧重发次数 |
| `bVelocityValid` | `BOOL` | — | 读速度后有效，写速后需重新读取。动作内指定的速度不能作为最新读回值 |
| `udiActualVelocity` | `UDINT` | — | 最近一次 ?2 读回的运行速度（步/秒） |

**FB 与发布结构的差异**　通道将 `byPumpErrorCode` 转为 `DosingPumpState.dwFaultCode`，将 `lrTargetVolumeMlOut` 发布为 `lrTargetVolumeMl`。`bSetStart` 和 `bSetStartTimeout` 由 Logic 在 `aDuKeState[i]` 中补入，再传给 `GVL_HMI.State.aDuKePumpState[i]`。查看 `udiActualSteps`、`bPumpIdle`、`nActiveStep`、`nTxStep` 和行程序号时，直接展开 Com 中的 `fbDosingPump1` 等实例。

### 6.5　超时、重试和故障

| 阶段 | 当前处理 |
|---|---|
| Logic 等待受理 | `SetStart` 最多等 100 ms。忙时丢弃普通请求，停止可以穿透忙态。同拍多条普通命令均丢弃，通信关闭时手动入口不会转发复位 |
| 单帧等待 | TCP 发送完成后开始计 500 ms，正常应答超时最多重发 2 次。重发会置 REP 位，序号字节和校验字节可能变化 |
| 泵已应答但仍忙 | 动作期间按 200 ms 间隔查询 `Q`。初始化耗时 3 s 时可能查询多次。每次收到有效忙应答不算通信超时 |
| 整体动作 | 基础时限 120 s。手动绝对移动按满行程 ÷ 速度再加 10 s 取较大值。加液单轮按吸排两程、稳液延时和 10 s 余量计算，至少为基础时限 |
| 应答重试耗尽 | 记录通信失败。已请求的停止优先，收尾后主动重建连接。重连间隔默认 3 s，不自动初始化、不重放历史动作 |
| 泵错与停止重叠 | 保留原泵故障。加液执行途中置 `bDispenseAborted`，停止自身的错误可在实例内部 `_uStopErrorID` 查看 |

[FB_DuKePump](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_DuKePump.TcPOU) · [FB_DuKeChannel](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_DuKeChannel.TcPOU) · [FB_DuKeManual](TwinCAT%20Template%20Project/Untitled1/POUs/Unit/FB_DuKeManual.TcPOU) · [FB_TcpPassthroughClient](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_TcpPassthroughClient.TcPOU) · [DosingPumpCommand](TwinCAT%20Template%20Project/Untitled1/DUTs/Command/DosingPumpCommand.TcDUT) · [DosingPumpState](TwinCAT%20Template%20Project/Untitled1/DUTs/DeviceState/DosingPumpState.TcDUT) · [ST_DuKeChannel](TwinCAT%20Template%20Project/Untitled1/DUTs/Command/ST_DuKeChannel.TcDUT)

<a id="auto"></a>

## 7　自动程序一般怎么调用

### 7.1　先决定由谁发命令

| 设备 | 自动逻辑准备什么 | 建议交接点 | 持续运行的部分 |
|---|---|---|---|
| 两种轴 | `AxisCommand` 的运动参数和一次性动作位 | Logic 选出唯一请求后交给对应 `GVL_Task.stPLT1…AxisExecute`，沿用 `FB_PLT_Manual` 的参数先写、触发位后写顺序 | Motion 拆包、轴 FB、状态发布 |
| 磐石泵 | `PumpCommand` | 向组件层的 `stPumpExecute` 提交，给出 `tPumpSetStartTimeout`，无需自行拼寄存器 | Logic 的设备 FB 和 Com 的 Modbus 转换器 |
| 度科泵 | 每台各一份 `DosingPumpCommand`，包含持续通信使能 | 在现有 `FB_DuKeManual.stHost` 前选出唯一命令，保留手动停止优先和请求清零回传 | Logic 的通道交接、Com 的 `FB_DuKeChannel` 和设备 FB |

现有工程只实现了手动入口。上述自动仲裁是接入建议，当前没有独立的自动命令 GVL。不要让手动和自动两边同时写同一组请求，也不要在自动程序里直接改 `Busy`、`SetStart`、锁或反馈值。

### 7.2　ST 示例 · 组织一笔自动请求

下面是 Logic 层的**命令准备片段**。示例局部结构需要交给上一节的唯一命令入口才能运行。`bIssueOnce` 由上层步骤在进入发送步时产生一拍。`bKeepDukeConnected` 由连接管理持续给定。数字仅用于说明字段关系，不能直接替代工艺参数和许可判断。

~~~iecst
VAR
    stSpinReq   : AxisCommand;       // 本拍旋转轴自动请求
    stPumpReq   : PumpCommand;       // 本拍磐石泵自动请求
    stDukeReq   : DosingPumpCommand; // 本拍度科泵自动请求
    bIssueOnce  : BOOL;              // 上层仅在发送步骤进入时给出一拍
    nOperation  : INT;               // 选择本拍要提交的操作
    bKeepDukeConnected : BOOL;       // 本台度科泵持续通信使能
    bDoseConfirmed     : BOOL;       // 本次加液已经得到独立确认及工艺许可
END_VAR
~~~

~~~iecst
// 先清本示例自行生成的请求位，仅清本地副本，不清跨任务的待接收请求。
stSpinReq.bMoveModulo := FALSE;
stSpinReq.bMoveVelocity := FALSE;
stPumpReq.bSetSpeed := FALSE;
stPumpReq.bReadSpeedTest := FALSE;
stDukeReq.bReadVelocity := FALSE;
stDukeReq.bSetVelocity := FALSE;
stDukeReq.bDispense := FALSE;
stDukeReq.bEnable := bKeepDukeConnected;

IF bIssueOnce THEN
    CASE nOperation OF
        10: // 旋转轴按最短路径定位
            stSpinReq.lrModuloPosition := 90.0;
            stSpinReq.nModuloDirection := 2;
            stSpinReq.lrVelocity := 30.0;
            stSpinReq.bMoveModulo := TRUE;
        20: // 旋转轴连续反转
            stSpinReq.lrVelocity := -30.0;
            stSpinReq.bMoveVelocity := TRUE;
        30: // 磐石泵写入转速
            stPumpReq.udiTargetRpm := 500;
            stPumpReq.bSetSpeed := TRUE;
        31: // 磐石泵单独读转速
            stPumpReq.bReadSpeedTest := TRUE;
        40: // 度科泵读取速度
            stDukeReq.bReadVelocity := TRUE;
        41: // 度科泵设定速度
            stDukeReq.udiVelocity := 600;
            stDukeReq.bSetVelocity := TRUE;
        42: // 度科泵在确认后提交定量加液
            IF bDoseConfirmed AND bKeepDukeConnected THEN
                stDukeReq.udiVelocity := 600;
                stDukeReq.lrTargetVolumeMl := 0.060;
                stDukeReq.bDispense := TRUE;
            END_IF;
    END_CASE;
END_IF;
~~~

这些局部脉冲适用于同扫已有接收方的情况。若接收方可能因取锁失败跳过该扫，例如 `FB_DuKeManual`，仲裁层应先将脉冲转存到持久请求结构，直至接收方清除或交接超时。只有接收方空闲且本次获得控制权时才转存，不能把 Busy 期间收到的新动作延后补发。

### 7.3　自动顺控怎么等结果

| 步骤 | 上层执行 | 转移条件 |
|---|---|---|
| 0 待命 | 核实本次设备、许可、连接、故障和本次命令的前置条件 | 获准后进入准备步 |
| 10 提交 | 锁存参数、提交一次，记录发送时间和提交前的状态 | 随即进入等待，不能每扫重发 |
| 20 等受理 | 观察本次请求交接和新状态，优先处理错误、撤销、超时 | 确认本次受理后等设备结果 |
| 30 等动作 | 按动作使用专属反馈。使能等 `bEnabled`，旋转等 `bInVelocity`，读取等本笔通信成功，加液等确认完成量 | 本笔成功进下一步，异常进故障处理 |
| 90 故障 | 记录当时的步骤、命令、错误码、反馈与已完成量，按设备状态决定停止或人工处理 | 不默认重发，不按旧 `bDone` 推进 |

当前共享结构没有贯穿整条链路的命令序号。对可能漏采 `Busy` 且连续两次结果相同的操作，仅凭一个保持的 `Done` 无法唯一识别是哪一笔。自动程序遇到无法确认的结果应停在待确认或超时分支，尤其不要自动重复加液。若后续需要严格逐笔确认，可在上层设计请求序号和对应完成序号。

<a id="errors"></a>

## 8　故障速查

**先看哪一层报错。** 轴先记录 `uErrorID`、`uHomeErrorID`。磐石泵同时看 `uErrorID` 和 `uCommErrorID`。度科泵同时看 `bSetStartTimeout`、`uCommErrorID`、`uErrorID`、`dwFaultCode`，必要时核对 `sLastCmdAscii`、`byLastStatusByte`、`sLastRespData`。下表均为十六进制，功能块也会透传底层 MC、NC、SDO、Socket 或 Modbus 错误码。

| 设备 | 代码 | 解释及先查项目 |
|---|---|---|
| 两种轴 | `80010004` / `8001000B` | 轴故障 / 驱动器设备故障 |
| 两种轴 | `80010010`～`80010014` | 依次为总超时、SDO 回读长度错误、驱动器状态异常、过程数据无效、异常退出超时 |
| 安川设零 | `80010015` / `80010016` / `80010017` | 配置无效 / 读取驱动器地址失败 / `607Ch` 回读不一致 |
| 磐石泵 | `E1100002` | 流量越界 |
| 磐石泵 | `E1100005` / `E1100007` | 写失败 / 读测试失败，底层未给出更具体错误 |
| 磐石泵 | `E1100008` / `E1100010` | 等待 Com 接收超时 / 常闭硬线故障或断线 |
| Modbus | `E1000001` / `E1000002` / `E1000003` | 通道参数无效 / 返回长度不符 / 底层出错但没有详细错误号 |
| Modbus | `8001` / `8002` / `8003` / `8004` | 功能未实现、地址或长度无效、寄存器数量错误、服务器错误。前三种直接结束，第四种允许重试 |
| TCP 透传 | `E2100001`～`E2100004` | 依次为 IP 或端口配置非法、发送长度非法、未连接、排空达到上限 |
| 度科通信 | `E2200001`～`E2200005` | 依次为未连接、应答重试耗尽、地址非法、命令长度非法、发送前排空失败 |
| 度科业务 | `E2200010` / `E2200011` / `E2200012` / `E2200013` | 行程或标定无效 / 参数或位置越界 / 未初始化 / 柱塞零位无效 |
| 度科业务 | `E2200014` / `E2200015` / `E2200016` / `E2200017` | 动作超时 / 执行许可丢失 / 泵仍忙 / 速度越界 |
| 度科业务 | `E2200018` | 写速预查期间命令许可撤销 |
| 度科泵本体 | `E2200101`～`E220010F` | `E2200100` 加泵应答低四位。例如泵报 6 时为 `E2200106`，按对应泵手册查原因 |

**两个容易误判的场景**

- **看到 100 ms 超时**　先看请求是否被 Com 收走，再查任务和通道锁。此时还不能推断设备已经收到报文。若已经收走，转查报文应答、重试和设备忙状态。
- **看到度科泵已连接却不能加液**　依次核实有效应答、初始化、柱塞零位、泵空闲、故障和中止记录。只读速度成功不能替代初始化。
