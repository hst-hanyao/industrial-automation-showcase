# PLC 腔室手自动互锁与命令交接设计记录

**适用范围**　以 `FB_PLT` 为例，记录单腔室控制权、原位二次确认、单次跑片及跨任务命令交接的约定。其他腔室可参考相同原则，各自维护状态。

**文档性质**　本文记录设计决定与后续分工。以工程提交 `aa1d85d` 为起点，已补入 PLT 手动命令隔离和原位二次确认。实际原位条件、模式切换流程及单次工艺尚未接入，未进行现场验收。设备引脚、单位和报文详见 [Control 层四类设备功能块使用手册](Control层四类设备功能块使用手册.md)。手册中的自动接入示例属于早期建议，涉及手自动隔离、命令归属和调度职责时，以本文为准。

## 1　已确定的运行方式

整机自动以**一盒晶圆**为任务单位。腔室以**单片工艺**为执行单位。每个腔室独立确认 Online 或 Offline，不额外增加一个 Manual / Auto 选择开关。

- **Online**　腔室由整机调度占用。即使暂时没有晶圆、没有动作，也不接受上位机的单腔室操作命令。停止由整机停止入口提出。
- **Offline**　腔室退出整机调度，空闲时可直接手动操作。在满足原位条件并按下 `Reset` 后，可由本地启动一次单片工艺。运行期间隔离普通手动操作。
- **各腔室独立**　整机有一盒晶圆正在生产，不意味着所有 Offline 腔室都禁止本地操作。是否能操作仍取决于本腔室状态和实际设备互锁。
- **路径可用性**　从 PLT 到 SRD 再到结束，只要存在至少一条符合本盒工艺要求的完整可用路径，就满足路径方面的自动启动条件。不要求全部腔室 Online。路径成立不替代其他整机启动条件。

例如，PLT1、PLT3 和 SRD2 在线，PLT2 和 SRD1 离线。若工艺允许走 PLT1 → SRD2 → 结束，则可以启动本盒任务。PLT2 仍可在自身条件允许时进行离线调试或独立单次跑片。

### 控制权与命令权限

| 本腔室状态 | 本地普通手动动作 | 原位确认 Reset | 本地单次启动 | 停止入口 |
|---|---|---|---|---|
| Offline，空闲，尚未确认 | 满足动作条件时允许 | 实际在原位时允许 | 禁止 | 本地腔室停止 |
| Offline，已完成原位确认 | 允许尝试，改变状态的尝试立即取消准备 | 不能代替启动 | 满足条件可启动一次 | 本地腔室停止 |
| Offline，单次跑片中 | 隔离设备级手动命令 | 禁止 | 禁止重复启动 | 本地腔室停止，具体收尾另行设计 |
| Online，等候调度 | 禁止 | 禁止 | 禁止 | 整机停止 |
| Online，执行整机派发的任务 | 禁止 | 禁止 | 禁止 | 整机停止 |

**停止权限的边界**　自动工艺中，上位机不能绕过腔室流程直接对单轴或单泵发 `Stop`、`Disable`、设备级 `Reset` 等手动请求。Online 时，本地腔室停止入口也不受理。该限制针对上位机的操作命令，PLC 内部的故障处置、执行许可撤销、整机停止和独立安全保护仍须有效。Online / Offline 切换请求由各腔室自行处理，状态显示以腔室确认的结果为准。

## 2　原位、Reset 和 ErrorReset

| 概念 | 含义 | 判断依据 |
|---|---|---|
| 实际原位 | 当前腔室满足规定的初始条件 | 实时位置、停稳、阀位及工艺指定的其他反馈 |
| 原位确认 `Reset` | 操作人员对当前原位做二次确认 | Offline 且允许确认时收到新的 Reset 请求 |
| 单次就绪 | 已完成本次确认，允许单次跑片 | 原位仍有效、确认未失效、本腔室允许启动 |
| 故障复位 `ErrorReset` | 处理故障后的复位请求 | 独立的故障处理流程，不自动生成原位确认 |

`Reset` 不直接驱动设备回原，不代替 `ErrorReset`，也不等同于轴的 `bHome`、`bSetPosition` 或设备 FB 的 `bReset`。故障复位完成后，单次启动仍按原位确认规则判断。Online 时 `ErrorReset` 的具体处置入口留给后续故障流程设计，不作为本地命令默认放行的例外。

### 单次跑片的确认规则

1. Offline 空闲时，人工将设备操作至原位。仅仅到达原位不会自动进入单次就绪。
2. 按下 `Reset` 时，`FB_PLT_HostCommand` 检查 `bHomeConfirmPermit`。只有许可有效且同扫没有改变设备状态的尝试，才置位 `bHomeConfirmed`。被拒绝的请求不保留。
3. 已就绪时，**只要在手动入口采到一次可能改变设备状态的人工请求，就立即取消原位确认**。不等命令被受理，不等阀到位，也不等设备实际动作。
4. 确认许可失效时立即撤销确认。即使许可随后恢复、被互锁拒绝的操作未使设备动作，或人工恢复了原位，仍须重新按 `Reset`。单纯读取状态不取消确认。
5. 单次启动受理后消耗本次确认。即使工艺正常结束并自动回到原位，**下一片也必须重新按 Reset**。

| 示例事件 | 实际仍在原位 | 原位确认有效 | 允许单次启动 |
|---|---|---|---|
| 刚回到原位 | 是 | 否 | 否 |
| 按 Reset，确认成功 | 是 | 是 | 是 |
| 尝试打开阀门，互锁拒绝 | 是 | 否 | 否 |
| 再次按 Reset | 是 | 是 | 是 |
| 手动打开阀门后又关闭，已恢复原位 | 是 | 否 | 否 |
| 重新确认并完成一次跑片，已回原位 | 是 | 否 | 否 |

**模式切换**　切换时重新检查该腔室规定的原位条件，不凭上次的就绪记录或固定等待一个扫描周期判定。通信设备是否纳入切换确认，后续由工艺程序作者逐项决定。例如某台泵不影响此次切换，就可以略过该泵的切换检查。该选择仅作用于切换条件，不改变设备自身的执行保护。

**同一扫描的处理顺序**　改变状态的人工请求与 Reset 同扫时，优先取消确认。手动许可撤销后，旧确认失效。后续编写单次启动时，应在 HostCommand 处理后读取本扫确认结果，避免同扫操作时用上一扫的确认启动。

## 3　手动命令许可与持续执行许可

保持现有程序结构。`FB_PLT` 计算本腔室手动许可，`FB_PLT_HostCommand` 只使用许可和相应命令条件，自动流程在 `FB_PLT_Auto` 中直接提交设备命令。当前不新增统一手自动选择 FB、命令序号系统或统一动作结果结构。

| 程序或数据区 | 约定职责 |
|---|---|
| `POU2ms_Logic` | 调用各腔室实例并将输出交给 `OutputMapping`，不保存或指定腔室模式 |
| `FB_PLT` | 每个实例独立维护输出 `stState.eMode`，根据本腔室模式计算 Online / Offline 和手动许可 |
| `FB_PLT_HostCommand` | 采样 HMI 原始请求，处理原位二次确认，按手动许可逐条放行或丢弃，不判断模式 |
| `FB_PLT_Manual` | 只按本次请求和对应动作许可转交。先写参数再置位，未获许可时不写执行区 |
| `FB_PLT_Auto` | 腔室自动工艺。动作前提、结果判断、超时、停止和异常分支由工艺程序作者编写 |
| `FB_PLT_Interlock` | 每扫输出逐动作命令许可和逐设备执行许可，不记错、不写命令 |
| `fbError`（`FB_PLT_Alarm`） | 分设备记录执行许可丢失。真实互锁接入后由此处根据原始反馈细分原因 |
| `GVL_Task` | 传递跨任务请求、许可和反馈。每台设备同一时刻只有一个普通命令写入方 |
| Motion / Com / Control | 按既有接口接收请求、执行设备动作、处理设备级保护和通信、返回实际状态 |

### 手动请求的处理顺序

1. 上位机对一次性动作只发一个脉冲。PLC 对**原始命令**采样并取上升沿，无论是否执行都按现有机制消费和清除请求。
2. 先从原始脉冲识别会改变设备状态的人工尝试，用于取消原位确认。仅查看互锁判断后的输出会漏掉被拒绝的尝试。
3. 再结合 `bManualLicensing` 和该条命令的有关条件，决定是否转交给 Manual。先采沿再判断许可，许可恢复本身不会把旧高电平变成新动作。
4. 被拒绝的请求不排队，回到 Manual 后不补发。交出手动控制权时撤回尚未取走的普通轴请求，保留已发出的停止、去使能和暂停。未获准的来源也不能覆盖正在使用的参数、持续使能或另一方待接收的请求。 Motion 已经采样的命令无法通过清空共享区撤回。当前保留这一交接方式，不增加模式切换握手。

### 命令许可按上位机动作命名

按**操作员可以发出的动作**逐项设置 BOOL 许可。当前三轴各 11 项、阴极泵 6 项，另有腔室原位确认，共 40 项。在 `fbPLT1.fbInterlock` 查看。例如 `bManualLiftAxisMoveAbsolutePermit` 控制手动升降轴绝对定位，`bManualPumpStopPermit` 控制本地阴极泵停止。

如果以后 HMI 提供五个固定位置，分别增加“手动去位置一”到“手动去位置五”的请求和许可。Manual 在获准时选用该位置的参数，共用底层绝对定位引脚。自动开始、自动停止也各有独立许可。它们是扩展示例，当前没有位置表或相应命令，未分配位置值和新增按钮。Control 命令仍使用独立引脚，不增加命令选择枚举或结构。

| 入口 | 受理条件 |
|---|---|
| 手动设备命令 | 仅 Manual 开放。SingleRun、Online、Unknown 隔离全部手动入口，包括手动停止和复位。内部停机、自动流程不使用手动许可 |
| 轴使能、回参、设坐标 | 入口已运行、空闲且执行许可有效。使能前须未使能。回参要求去使能并停稳，设坐标要求停稳。驱动仍在发令时复核回参条件 |
| 轴定位与速度运行 | 轴已使能、就绪且无故障。手动入口忙时不发普通运动命令；连续运行到速释放后可重新变速 |
| 轴暂停、停止、去使能及复位 | 暂停允许打断运动，停止和去使能不依赖空闲或执行许可。设备复位在空闲或回参取消时允许，不替代腔室原位确认 |
| 阴极泵硬线命令 | `Manual` 按停止、复位、启动的顺序只转发一条获准的硬线命令。停止不受通信忙闲影响，且同扫不转发串口请求 |
| 阴极泵复位 | `bManualPumpResetPermit` 要求手动许可有效，且上一扫的 `bRunEnableOut` 和 `bResetOut` 均为 FALSE。运行使能有效时先停止，待使能输出撤销后重新发复位 |
| 阴极泵启动 | 要求命令接收就绪、命令许可与执行许可有效、常闭故障输入正常、复位输出为 FALSE。复位期间的启动请求不补发 |
| 阴极泵串口命令 | 设速、设流量检查接收就绪、写许可、执行许可和通道空闲。诊断读要求接收就绪、通道空闲，不依赖执行许可 |
| 腔室原位确认 | `Interlock` 计算 `bManualHomeConfirmPermit := bManualLicensing AND bAtHome`。经 `bHomeConfirmPermit` 传给 `HostCommand`，置位和保持共用此许可。同扫撤销优先 |

Interlock 不增加多命令计数或排队。Manual 按动作许可筛选后交接。Control 保留单脉冲接口保护和设备执行条件。公共 `bCommandPermit` 不接手动模式信号，避免自动运行时封住设备。命令许可在受理后消失不会打断本笔动作。执行许可独立于 Busy，不能由命令许可反推。

### 执行许可与 Error 记录

**目前无真实外部互锁，Lift、Tilt、Spin、阴极泵的执行条件均按 TRUE 占位。** 后续在 Interlock 各设备段逐条替换为实际反馈条件。占位值不证明气缸到位或设备可安全运行。硬线故障、驱动反馈检查和独立安全回路仍然有效。

- 三轴的执行许可经 GVL_Task 传到 Motion，每次调用都传给轴 FB。撤销时立即撤销软件使能，清除运动触发和未完成的成功结果，回参或设零走取消路径。保持周期调用，等在途 MC、SDO 释放。复位和状态读取独立处理。恢复后须重新发令，禁止自行续跑。
- 阴极泵在 Logic 内直接传递执行许可。撤销时拉低运行使能，撤回尚未被 Com 受理的写请求。已受理的通信等待收尾，许可恢复不自动启动。
- Error 按设备记录许可从 TRUE 变为 FALSE 的事件，保留到许可恢复并收到该设备获准的复位请求。记录不反向锁住 Interlock。清除记录只表示收到了获准的复位请求，不能据此判断轴的 `MC_Reset` 已完成。启动初值不产生下降沿。当前只能定位到哪台设备丢失执行许可，不能虚构具体气缸或传感器原因。腔室原位确认不清故障记录。
- 仅修改 PLT 三轴和阴极泵。独立度科泵、本地调试泵和 HMI 的 ADS 布局保持不变。

### PLT1 已接入的接口

每个 `FB_PLT` 实例在自己的 `VAR_OUTPUT` 结构体 `stState` 中保存 `eMode`。例如 PLT1 的运行模式为 `fbPLT1.stState.eMode`，新增 PLT2 时使用 `fbPLT2.stState.eMode`，两者独立。上位机和整机调度提出请求，后续由对应腔室检查条件并更新自身模式。上位机读取发布结果，不直接写状态，也无需额外增加手自动切换按钮。

调试阶段，`FB_PLT` 的输出在实例初始化时将 `eMode` 设为 `E_PLTMode.Manual`，每扫保留当前模式。正式模式切换和开机确认流程尚未接入。手动许可在 `FB_PLT` 内按 `stState.bManualLicensing := (stState.eMode = E_PLTMode.Manual)` 计算，`HostCommand` 只接收许可。

| 腔室模式 | bOffline | bOnline | bManualLicensing |
|---|---|---|---|
| `Unknown` 状态未确认 | FALSE | FALSE | FALSE |
| `Manual` 离线空闲 | TRUE | FALSE | TRUE |
| `SingleRun` 离线单次运行 | TRUE | FALSE | FALSE |
| `Online` 整机接管，含等待调度 | FALSE | TRUE | FALSE |

| 接口 | 用途 |
|---|---|
| `POU2ms_Logic.fbPLT1.stState.eMode` | PLT1 实例维护的当前模式，供 PLC 侧读取 |
| `GVL_HMI.State.PLT1_State.eMode` | 由 `OutputMapping` 发布给上位机的本扫模式快照 |
| `POU2ms_Logic.fbPLT1.bAtHome` | 实际原位预留点，初值 FALSE。后续在 `FB_PLT` 的原位判定注释处按本扫反馈计算 |
| `GVL_HMI.stPLT1Command.bReset` | 腔室原位二次确认脉冲。独立于三轴和阴极泵各自的故障复位 |
| `GVL_HMI.State.PLT1_State.bManualLicensing` | 本腔室手动许可，覆盖三轴和阴极泵的全部设备级手动请求 |
| `GVL_HMI.State.PLT1_State.bAtHome` | 实际原位条件的当前结果 |
| `GVL_HMI.State.PLT1_State.bHomeConfirmed` | 原位二次确认锁存结果。单次工艺还需判断自身的其他启动条件 |

单次启动受理时切入 `SingleRun`，HostCommand 看到许可撤销即清除确认。流程完成后回到 `Manual` 仍须重新按 Reset。自动流程尚未实现，当前不会自行切换状态。现有 PLT 手动入口只有三轴和阴极泵，独立的度科泵入口不在本次范围内。后续扩充手动命令时，需要同步检查 `_bChangeAttempt` 的取沿范围与只读例外。

## 4　自动程序写到哪里

| 设备 | 自动程序提交位置 | 接收与反馈 |
|---|---|---|
| Lift、Tilt、Spin | 经 `VAR_IN_OUT` 引用对应的 `AxisCommand`。PLT1 对应 `GVL_Task.stPLT1LiftAxisExecute`、`stPLT1TiltAxisExecute`、`stPLT1SpinAxisExecute` | Motion 拆包并调用轴 FB，读取对应的 `AxisState` |
| 磐石泵 | PLT 内部 `stPumpExecute`，类型为 `PumpCommand` | `FB_PLT_ComponentControl` 调用 `FB_PanShiPump`，由泵 FB 管理寄存器、换算和 Modbus 交接，读取 `stPumpState` |
| 度科泵 | 按泵号使用 `GVL_Task.aDuKePumpExecute[i]`，遵守 `ST_DuKeChannel` 交接规则 | `FB_DuKeChannel` 调用 `FB_DuKePump`，设备反馈在 `GVL_Task.aDuKePumpState[i]`，交接状态另由 Logic 汇总 |

**交接约定**

- Motion 成组发布三轴反馈，Logic 取完整快照。反馈取锁失败时当扫关闭依赖就绪的手动入口。停止、去使能和执行许可不等待反馈锁。
- 轴先填写本笔参数，最后置位一次命令。未被 Motion 取走的普通请求不允许另一来源覆盖。轴使用现有 `AxisCommand`，不套用泵的 `SetStart`。
- 两类泵沿用现有通信交接。Logic 发布 `SetStart`，Com 受理时置 `Busy` 并清 `SetStart`。锁只保护交接数据，普通请求在 Busy 期间直接丢弃。自动流程不依赖排队。
- 手动交接超时为 100 ms。自动流程的等待和超时判断由工艺程序作者确定。通信层按现有规则处理可重试故障，读写最多重试两次，上层不自动补发失败动作。
- 请求被取走、动作完成、设备实际达到工艺条件是三个不同事件。自动流程自行确认本笔动作，避免沿用上一笔保持的 `Done`。本次没有规定新的确认协议。

### 度科泵的 Enable 只需写一次吗？

**可以。按现有 PumpHmi 路径，连接时写一次 `GVL_HMI.aDuKePumpCommand[i].bEnable := TRUE`，需要断开时写 FALSE。** 在此期间让这个值保持即可。上位机无需每个扫描周期重写，PLC 也不会因此每扫发送一条使能报文。

| 对象 | 当前源码行为 |
|---|---|
| 轴 `bEnable` | 一次性请求。轴 FB 采样后清除输入，受理后由内部 `bPowerEnableReq` 保持使能请求，去使能使用 `bDisable` |
| 度科泵 `bEnable` | 持续的 TCP 连接使能。`FB_DuKeManual` 每次取得锁后将当前值传给通道，`FB_DuKeChannel` 把它传给泵 FB。若只维持一拍就恢复 FALSE，泵会进入关闭通信流程 |
| 度科泵 `bInit`、`bDispense`、`bReadVelocity` 等 | 一次性业务请求，分别触发初始化、加液、读速度等事务。打开连接本身不会触发这些动作 |

**当前实现的交接注意点**　如果自动程序只在 `GVL_Task.aDuKePumpExecute[i].bEnable` 写一次 TRUE，现有 `FB_DuKeManual` 仍可能在下一次取得锁时从 HMI 复制 FALSE，并清掉 `SetStart`。后续接入自动控制时须明确谁维护连接使能，保证当前拥有控制权的一方写一次后能保持，另一方不覆盖。保留电平接口还是另加脉冲式 Enable / Disable 接口尚未确定。本次没有改变协议，也没有增加空闲轮询。

## 5　整盒调度与腔室异常处理的后续方向

本节只记录当前设想，暂不实现调度、机械手动作或 Error 程序。

- **上位机**根据当前晶圆盒下发生产任务、规划每片晶圆的路径。
- **PLC**对每片晶圆独立计时，按任务和时序向机械手发送命令。各腔室独立维护运行、停止和故障状态。具体异常步骤由后续工艺设计确定。
- **PLT1 故障示例**　原计划有 5 片走 PLT1。第 2 片在 PLT1 内发生 Error 时，第 2 片在该腔室完成 Error 处理程序后停止，等待操作人员后续处置。原计划后续走 PLT1 的第 3～5 片不再进入设备。此处的限制发生在入机前，不能理解成只禁止进入 PLT1。
- 不预设故障后自动改道、自动重派或自动恢复。对其他路径、已入机晶圆和共享资源的详细处置尚未定义。Online 禁止本地腔室停止命令与 PLC 内部腔室独立故障停机可以同时成立。

## 6　后续实现核对表

以下是设计验收场景，尚未执行现场测试。

| 场景 | 预期结果 |
|---|---|
| PLT1 进入 Online，PLT2 保持离线空闲 | PLT1 的手动许可撤销，PLT2 的模式和许可保持不变 |
| 只有一条符合要求的完整路径可用 | 不因其他腔室 Offline 而否决整盒任务的路径条件 |
| 整机运行期间，另一腔室已 Offline 且满足本地条件 | 该腔室可手动操作或完成确认后单次跑片，无需另切手动模式 |
| Online 空闲时发手动定位、原位 Reset、单次启动或本地腔室停止 | 本地请求均不放行，返回 Offline 后不补发 |
| Offline 已就绪，人工尝试开阀被互锁拒绝 | 阀不动，原位确认取消，必须重新按 Reset |
| Offline 已就绪，仅查询泵转速 | 读取本身不取消原位确认 |
| ErrorReset 已完成，设备实际在原位 | 不自动生成本次原位确认 |
| 一次跑片正常完成并回原位 | 下一次跑片前仍须重新按 Reset |
| 度科泵通过现有 HMI 写一次 TRUE 并保持 | 持续允许连接，不逐扫发使能报文，不自动执行加液 |
| 第 2 片在 PLT1 出错，后续 3 片原定走 PLT1 | 第 2 片完成腔室 Error 流程后停止等待人工，后续 3 片不再入机 |
| 手动定位过程中执行许可失效 | 断软件使能、撤下运动触发、Error 记录对应轴，恢复后不补发 |
| 轴忙时手动发停止或者去使能 | 入口允许停止或去使能，普通定位不放行 |
| 手动泵写请求还在等待 Com 受理时执行许可失效 | 撤下使能并取消未受理写，不重新提交 |
| 泵运行使能有效时单独按复位 | 不发复位，不因复位请求停泵。停止并撤销使能后需重新按复位 |
| 泵运行、复位输出均为 FALSE，启动和复位同扫获准 | 只发复位。脉冲结束后不自动启动 |
| 泵停止、复位和启动同扫请求，手动许可有效 | 只发停止，不补发其他请求 |
| 原位确认许可撤销后恢复 | 原确认已清除，需重新按 Reset |

### 当前源码定位

- [E_PLTMode](TwinCAT%20Template%20Project/Untitled1/DUTs/DeviceState/PLT/E_PLTMode.TcDUT) · [POU2ms_Logic](TwinCAT%20Template%20Project/Untitled1/POUs/Tasks/POU2ms_Logic.TcPOU) · [OutputMapping](TwinCAT%20Template%20Project/Untitled1/POUs/Unit/OutputMapping.TcPOU)
- [FB_PLT](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/FB_PLT.TcPOU) · [FB_PLT_HostCommand](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_HostCommand.TcPOU) · [FB_PLT_Manual](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_Manual.TcPOU)
- [FB_PLT_Alarm（fbError）](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_Alarm.TcPOU)
- [FB_PLT_Auto](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_Auto.TcPOU) · [FB_PLT_Interlock](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_Interlock.TcPOU) · [PLT_State](TwinCAT%20Template%20Project/Untitled1/DUTs/DeviceState/PLT/PLT_State.TcDUT)
- [DukeAds.cs](PumpHmi/DukeAds.cs) · [FB_DuKeManual](TwinCAT%20Template%20Project/Untitled1/POUs/Unit/FB_DuKeManual.TcPOU) · [FB_DuKeChannel](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_DuKeChannel.TcPOU) · [FB_DuKePump](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_DuKePump.TcPOU)
