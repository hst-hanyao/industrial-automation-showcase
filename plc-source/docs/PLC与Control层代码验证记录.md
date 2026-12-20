# PLC 与 Control 层代码验证记录

- **验证日期**　2026-12-19（二轮复验及修复后专项复核）
- **验证基线**　PLC 仓库 `master` 分支 `c6b9b02` 及本地未提交更新。专项复核覆盖 `FB_PLT_Interlock`、`FB_PLT_Manual`、`FB_PLT_HostCommand` 和 `AxisState`。
- **依据文档**：
  - [PLC 腔室手自动互锁与命令交接设计记录](PLC腔室手自动互锁与命令交接设计记录.md)
  - [Control 层四类设备功能块使用手册](Control层四类设备功能块使用手册.md)
  - [TwinCAT PLC 与 PumpHmi 项目规则（AGENTS.md）](AGENTS.md)
- **验证方式与边界**　二轮复验静态检查了 ST 源码、工程配置、编译产物和 `PumpHmi` 源码。修复后复核了上述四个文件，对泵和原位确认的条件分支进行了离线模拟。**未执行 TwinCAT 编译、Runtime 或实机验证。**

---

## 1　总体结论

第一轮核验指出的实质代码问题**已基本修复到位**；本轮新落地的逐动作手动许可（`fbInterlock` 40 项）、执行许可丢失记录（`fbError`）、三轴反馈成组快照锁（`GVL_Task.bPLT1AxisStateLock`）、退出 `Manual` 撤回未消费轴请求、Control 层移除软请求错锁存、磐石泵锁内撤回未受理写请求及度科泵 `16#E2200018` 均与更新后的两份文档**高度一致**。

本次已处理泵手动命令互斥、原位确认许可和轴状态注释。四个 Control 功能块、Error 和手自动跨任务交接逻辑保持不变。

| 编号 | 处理状态 | 模块 / 文件 | 当前状态与摘要 |
|---|---|---|---|
| 1 | 编译不同步 | `Untitled1.tmc` | 仅停留在 `07:32:46`（含 `c6b9b02` 符号），尚未包含 `09:25` 本轮大改的新增符号和接口变更 |
| 2 | 保持现状 | `FB_PLT` / `FB_PLT_Alarm` | Error 记录不反锁 Interlock。按获准的复位请求清记录，不能据此确认轴已复位 |
| 3 | 已修复 | `FB_PLT_Interlock` / `FB_PLT_Manual` | 运行使能有效时拒绝复位。手动硬线命令按停止、复位、启动的顺序处理 |
| 4 | 已修复 | `FB_PLT_HostCommand` | 原位确认置位和保持统一使用 `bHomeConfirmPermit` |
| 5 | 注释已更新 | `FB_AxisPanasonic` / `FB_AxisYaskawa` / `AxisState` | 删除请求错误旧描述，轴直接调用的判断条件保持不变 |
| 6 | 沿用提醒 | `PumpHmi` / `TwinCAT Template Project.tsproj` | `PumpHmi` 仍未读 `bManualLicensing` / `eMode`；`.tsproj` 优先级仍为 `ComTask(2) > SafTask(4) > LogicTask(10) > MotionTask(20)` |

---

## 2　第一轮问题修复跟踪

| 原编号 | 第一轮问题 | 当前状态 | 核验依据 |
|---|---|---|---|
| 原 2.1 | `FB_DuKePump` `cManualMoveAbs` 漏清 `bVelocityValid` | **已修复** | [FB_DuKePump.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_DuKePump.TcPOU) 第 1151 行已补 `bVelocityValid := FALSE;` |
| 原 2.2 | `Untitled1.tmc` 缺少 `E_PLTMode`、`PLT_State` 新字段与 `PLT_Command.bReset` | **部分更新（仍需重编）** | `07:32:46` 已编入 `c6b9b02` 改动（`PLT_State` 实测 40 B、`stPump` 偏移 8、`HMI_State` 760 B），但早于 `09:25` 本轮改动，详见第 3.1 节 |
| 原 2.3 | 轴软请求错污染 `bError`、`uHomeErrorID` / `bDriveIoValid` 两轴不一致 | **已修复** | 两轴移除 `80010001..03 / 05..0A` 软请求错；`FB_AxisYaskawa`（第 654 行）统一 `uHomeErrorID` 仅在 `cMotionStepHome` 汇总；`FB_AxisPanasonic`（第 998 行）补齐 `NOT fbReadStatus.Error` 并在第 897 行于 `NOT bExecutePermit` 时直拉 `Controlword.3 := FALSE`；手动路径在 `FB_PLT_Interlock` 统一拦截 `bError` |
| 原 2.4 | `FB_DuKePump` `bSetVelocity` 命令许可报错语义不一致 | **已修复** | 入口改由 `_bNewCommand`（第 1627～1631 行）与其他命令统一静默拦截；写前 `Q` 期间撤销命令许可由 `_bWritePermitLost` 锁存并单独报 `16#E2200018 (cErrCommandPermitLost)`（第 1357～1383 行） |
| 原 2.5 | `PumpHmi` 未读取 `PLT1_State.bManualLicensing` | **未改动（沿用）** | `PumpHmi` 本轮未修改，详见第 3.6 节 |
| 原 2.6 | `LogicTask` 与 `MotionTask` 跨任务轴状态撕裂及任务优先级 | **撕裂已解决，优先级沿用** | 新增 `GVL_Task.bPLT1AxisStateLock` 成组发布与读取，消除半帧撕裂；任务优先级与硬件链接现状沿用，详见第 3.6 节 |

---

## 3　复核结果与保留的边界

### 3.1　【编译产物不同步】二轮复验时的 `Untitled1.tmc` 早于源码更新

- **位置**：[Untitled1.tmc](TwinCAT%20Template%20Project/Untitled1/Untitled1.tmc)（`ChangeDate = 2026-12-19T07:32:46`）与 14 个 `09:25:06` 修改的 ST / 工程文件
- **核验现象**：
  - `07:32:46` 的 `.tmc` 已包含 `E_PLTMode`（16 bit）、`PLT_State`（320 bit = 40 B，`eMode` 位于 `BitOffs=48`，`stPump` 保持 `BitOffs=64`）、`PLT_Command.bReset`（`BitOffs=2304`），`HMI_State` 保持 `6080 bit`（760 B）；
  - 但 `.tmc` 中**尚不存在**本轮 `09:25` 新增符号：`GVL_Task.bPLT1AxisStateLock`、`bPLT1LiftAxisExecutePermit` / `Tilt` / `Spin`、`FB_PLT.fbInterlock`、`FB_PLT.fbError`、`FB_PLT_Interlock` 40 项手动许可、`FB_PLT_Alarm` 4 项丢失标志、`FB_DuKePump.cErrCommandPermitLost` 等。
- **建议**：在 TwinCAT XAE 中重新编译 `Untitled1`，确认全部 ST 改动零错误并刷新 `.tmc` 及 `.tsproj` 的 `TmcHash`。

---

### 3.2　【保持现状】执行许可丢失记录与设备复位

- **源码位置**：
  - [FB_PLT_Interlock.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_Interlock.TcPOU)（第 94～159 行）
  - [FB_PLT.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/FB_PLT.TcPOU)（第 112～125 行）
  - [FB_PLT_Alarm.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_Alarm.TcPOU)（第 35～62 行）
- **处理决定**
  1. `fbError` 仅记录各设备执行许可丢失，不反向锁住 `fbInterlock`。许可恢复后按各动作的条件受理新请求，不自动续跑。
  2. 许可恢复且收到对应设备获准的复位请求后清记录，不等待 `MC_Reset.Done`。若同一轴的复位和定位均获准且 Motion 同扫收到两条脉冲，轴会因 `bSinglePulse = FALSE` 丢弃两条命令，记录仍可能已经清除。本轮保留这一边界，不增加通用多命令仲裁。

---

### 3.3　【已修复】PLT 手动入口的磐石泵运行与复位互斥

- **源码位置**：
  - [FB_PLT_Interlock.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_Interlock.TcPOU)（第 153～156 行）
  - [FB_PLT_Manual.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_Manual.TcPOU)（第 244～251 行）
  - [FB_PanShiPump.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_PanShiPump.TcPOU)（第 180～199 行）
- **原问题**　同扫启动和复位可能同时拉高两路输出。即便只发一条复位请求，先前已保持的运行使能也可能继续有效。
- **修复结果**　`Interlock` 仅在手动许可有效且 `bRunEnableOut`、`bResetOut` 均为 FALSE 时允许复位。`Manual` 优先处理停止，其余硬线命令用 `IF / ELSIF` 先处理获准的复位，再考虑启动。被拒绝的请求不排队。直接调用 `FB_PanShiPump` 不经过这两层。
- **离线模拟**　1,536 组条件组合全部通过。初始输出取两路均关、仅运行使能有效、仅复位有效三种状态，分别组合手动许可、接收就绪、命令许可、执行许可、故障常闭输入、启动、停止、复位和通信忙九个布尔量。检查了命令优先级、脉冲消费和两路输出互斥。定时器按未到时处理，未测量实际脉宽。

---

### 3.4　【已修复】原位确认置位与保持共用许可

- **源码位置**：[FB_PLT_HostCommand.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_HostCommand.TcPOU)（第 367～375 行）
- **修复结果**　原先撤销分支重复判断手动许可与原位条件。现在 `bHomeConfirmPermit` 失效或出现 `_bChangeAttempt` 时，立即清除 `bHomeConfirmed`。许可恢复后需要新的确认沿。保留 `bAtHome` 输入接口，原位条件由 Interlock 计算许可时使用。
- **离线模拟**　64 组条件组合全部通过。分别改变上次确认状态、确认沿、确认许可、改变状态的尝试、手动许可和原位输入。独立设置许可与原始输入，检查确认脉冲及锁存结果是否只按统一许可、确认沿和改变状态的尝试处理。

---

### 3.5　【注释已更新】轴状态与驱动直调边界

- **直调轴 FB 的 `bError` 边界**：[FB_AxisPanasonic.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_AxisPanasonic.TcPOU)（第 804 行）与 [FB_AxisYaskawa.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_AxisYaskawa.TcPOU)（第 515 行）在 `ACT_ProcessCommand` 中仅校验 `NOT bAxisFault`，未校验 `NOT bError`。手动路径已由 `FB_PLT_Interlock` 的 `NOT st*AxisState.bError` 拦住；但后续 `FB_PLT_Auto` 或在线直调轴 FB 时，若此前出现仅置 `bError` 而不置 `Axis.Status.Error` 的故障（如 MC 参数错或 CoE 设零校验错），驱动层不会自动阻止后续运动，上层顺控须先检查 `bReady` / `NOT bError`。
- **注释核对**　[AxisState.TcDUT](TwinCAT%20Template%20Project/Untitled1/DUTs/Axis/AxisState.TcDUT)（第 24～25 行）已从 `bError` 和 `uErrorID` 注释删除“请求”字样，字段类型和顺序不变。

---

### 3.6　【沿用提醒】`PumpHmi` 与 `.tsproj` 任务优先级 / 现场接线

- **`PumpHmi`**：本轮未修改，[PumpAds.cs](PumpHmi/PumpAds.cs)（第 57～62、75 行）只订阅 `GVL_HMI.State.PLT1_State.stPump`（32 B 偏移仍兼容），不读取 `PLT1_State.bManualLicensing` / `eMode`。若将 PLT1 切出 `Manual`，`PumpHmi` 仍会允许点击发送并提示“请求已写入 PLC”，实际会被 `FB_PLT_HostCommand` 静默丢弃。另外主上位机 `WaferElectroplatingMachine` 仍停留在 `2026-11-04` 基线。
- **`.tsproj` 任务优先级**：仍为 `ComTask(2) > SafTask(4) > SvbTask(8) > LogicTask(10) > MotionTask(20)`。三轴反馈撕裂风险已由 `GVL_Task.bPLT1AxisStateLock` 解决，但实机联调前仍建议复核 `ComTask` 优先级高于 NC 与 `MotionTask` 的实时性影响。
- **硬件链接现状（与文档一致）**：`.tsproj` 仅链接 `PLT1_Spin` 的 NC 与驱动 PDO；`PLT1_Lift` / `PLT1_Tilt` 过程数据与磐石泵硬线 IO 均未链接。

---

## 4　本轮核对通过清单

### 4.1　PLT 逐动作许可、执行许可与跨任务交接（文档 1）

- **腔室模式与接口**：[E_PLTMode.TcDUT](TwinCAT%20Template%20Project/Untitled1/DUTs/DeviceState/PLT/E_PLTMode.TcDUT)、[PLT_State.TcDUT](TwinCAT%20Template%20Project/Untitled1/DUTs/DeviceState/PLT/PLT_State.TcDUT)、[PLT_Command.TcDUT](TwinCAT%20Template%20Project/Untitled1/DUTs/Command/PLT_Command.TcDUT)、[FB_PLT.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/FB_PLT.TcPOU) 四态真值表、初值 `Manual`、`bAtHome := FALSE` 预留点均一致。
- **逐动作命令许可（40 项）与执行许可（4 项）**：[FB_PLT_Interlock.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_Interlock.TcPOU) 覆盖三轴各 11 项、阴极泵 6 项及腔室原位确认 1 项；`b*AxisExecutePermit` 独立于 Busy 与反馈锁，当前以 `TRUE` 占位；`bPumpExecutePermit` 保留外部撤销入口。
- **执行许可丢失记录**：[FB_PLT_Alarm.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_Alarm.TcPOU) 启动初值 `_bPrev*Permit = FALSE` 不产生首扫虚报，分设备锁存 `TRUE -> FALSE` 下降沿，仅在许可恢复后收到对应设备获准的复位（且不与同扫 Stop/Disable 冲突）时清除，腔室原位 `bReset` 不清 `fbError`。
- **退出手动撤回未取走普通轴请求**：[FB_PLT.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/FB_PLT.TcPOU) 第 51～76 行仅在交出 `Manual` 控制权当扫清掉三轴 8 项普通脉冲，保留 `bStop` / `bDisable` / `bHalt`，不覆写轴参数，也不在自动模式反复清空。反馈快照锁只保护状态复制。清空共享区无法撤回 Motion 已采样的命令。当前保留原交接方式，不增加握手。
- **三轴反馈成组快照锁**：[GVL_Task.TcGVL](TwinCAT%20Template%20Project/Untitled1/GVLs/GVL_Task.TcGVL)、[POU1ms_Motion.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Tasks/POU1ms_Motion.TcPOU)、[POU2ms_Logic.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Tasks/POU2ms_Logic.TcPOU) 使用非阻塞 `Tc2_System.TestAndSet(GVL_Task.bPLT1AxisStateLock)`；取锁失败时当扫清 `bCommandReceiverReady` 关闭依赖就绪的手动入口，停止、去使能与执行许可更新不受阻塞；`bPLT1*AxisExecutePermit` 启动默认 `FALSE`，`LogicTask` 首扫前安全抑制使能。
- **原始沿采样与原位二次确认**：[FB_PLT_HostCommand.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Equipment/PLT/Internal/FB_PLT_HostCommand.TcPOU) 40 路沿检测先采沿、保 1 扫、次扫清零重装；`_bChangeAttempt` 覆盖 `1..39` 且排除 `36`（阴极泵读转速），同扫冲突优先撤销 `bHomeConfirmed`，拒绝请求切回 `Manual` 不补发。
- **度科泵 `bEnable` 保持路径**：[DukeAds.cs](PumpHmi/DukeAds.cs)、[FB_DuKeManual.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Unit/FB_DuKeManual.TcPOU)、[FB_DuKeChannel.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_DuKeChannel.TcPOU)、[FB_DuKePump.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_DuKePump.TcPOU) 保持写一次 `TRUE` 长连接、空闲不发查询帧的约定。

### 4.2　Control 层四类设备功能块与工程清单（文档 2）

- **引脚、初值、调用片段与错误码**：四类设备及辅助 FB 全部输入/输出引脚、显式初值、手册示例代码片段（含更新后的 `POU1ms_Motion` `bExecutePermit` 传参）及手册第 8 节全部十六进制错误码（`80010004`、`8001000B`、`80010010..17`、`E1100002/05/07/08/10`、`E1000001..03`、`8001..8004`、`E2100001..04`、`E2200001..05`、`E2200010..18`、`E2200101..0F`）均 100% 一致。
- **松下轴与安川轴**：多普通脉冲同扫不启动新动作且不锁存请求错；`bDisable` / `bStop` 优先；`bExecutePermit` 撤销当扫撤使能与运动触发、取消回参/设零且保留独立 `MC_Reset` 完成；松下在读写 `6098h` 前即处理 `bHomeCancel` 并直拉 `Controlword.3 := FALSE`；双 `MC_MoveVelocity` 乒乓与到速释放后经 `fbInterlock` 再次变速均通路一致。
- **磐石泵与 Modbus 8 通道**：[FB_PanShiPump.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_PanShiPump.TcPOU) 与 [FB_ModbusChannel.TcPOU](TwinCAT%20Template%20Project/Untitled1/POUs/Control/FB_ModbusChannel.TcPOU) 的寄存器零基地址（`0004` / `000C` / `0000`）、高字在前、流量 ×10 与 `0..100`（含 NaN 防护）、1 s 复位脉冲、100 ms `SetStart` 交接超时、`_bCancelWrite` 锁内撤回未受理写请求、已受理事务继续收尾、1 s × (1+2 次重试) 均一致。
- **修复后文件检查**　四个修改文件的 XML 解析、UTF-8 编码、换行及 `git diff --check` 检查通过。
- **度科泵与 TCP 透传 / PumpHmi**：通道参数、OEM 帧组包与 XOR / REP 重发验算、`cManualMoveAbs` 清 `bVelocityValid`、写前 `Q` 期间撤命令许可报 `16#E2200018`、多行程拆解与单轮超时重置、原泵错与 `T` 重叠保留首错并将停止错误记入 `_uStopErrorID`、`PumpHmi` 32 B / 240 B 字节映射均一致。
- **工程清单完整性**：[Untitled1.plcproj](TwinCAT%20Template%20Project/Untitled1/Untitled1.plcproj) 包含的 `.TcPOU` / `.TcDUT` / `.TcGVL` / `.TcTTO` 与磁盘文件一一对应，无孤立或漏登记文件。

---

## 5　建议后续处理顺序

1. 后续编译时用 TwinCAT XAE 核对全部源码变更并刷新 `Untitled1.tmc` 与工程哈希。
2. 自动流程接入时按动作检查设备就绪和故障状态，区分 Error 记录清除与设备实际复位结果。
3. **联调前复核任务与接线**：评估 `.tsproj` 中 `ComTask` / `SafTask` / `LogicTask` / `MotionTask` 优先级安排，并补齐 Lift / Tilt 与磐石泵现场 IO 链接。
4. **同步测试工具与主上位机**：为 `PumpHmi` 补入 `bManualLicensing` 状态提示/拦截，并按新版 PLC 接口规划 `WaferElectroplatingMachine` 同步。

---

## 6　StatePublish 状态发布补齐记录（2026-12-20）

- **新增数据契约**：`PLT_AxisPermitState`（12 项 BOOL）、`PLT_PumpPermitState`（7 项 BOOL）、`PLT_PermitState`（40 项逐动作命令许可 + 4 项执行许可）、`PLT_PermitLostState`（4 项 `fbError` 锁存标志），均已登记至 `Untitled1.plcproj`。
- **新增发布功能块**：`FB_PLT_StatePublish`，在 `FB_PLT` 完成组件控制后统一将 `eMode`、离线/在线、手动许可、原位确认、阴极泵状态、三轴稳定快照、`bAxisSnapshotFresh`、44 项许可与 4 项许可丢失记录写入 `PLT_State`，并以非零递增 `udiPublishSeq / udiPublishSeqEnd` 配对。
- **保持二进制兼容**：`PLT_State` 前 40 字节布局保持不变，`stPump`（32 B）与 `aDuKePumpState`（720 B）按符号名读取兼容现有 `PumpHmi`。
- **整包发布头尾序号**：`HMI_State` 增加 `udiSequenceBegin / udiSequenceEnd`，由 `OutputMapping` 每扫成对更新；物理硬线 DO/AO 映射仍待现场点表接入。
- **锁竞争防闪断与计时修复**：
  - `POU2ms_Logic` 保留 `_st*AxisStable` 稳定快照并通过 `_bAxisSnapshotFresh` 传递新鲜度，`FB_PLT` 仅在送往 `fbInterlock` 的局部副本 `_st*AxisForInterlock` 上置低 `bCommandReceiverReady`，避免对外发布闪断；
  - `FB_DuKeManual` 在锁竞争提前 `RETURN` 前按 `_bSetStartPending` 持续推进 `_tonSetStart`，避免 100 ms 交接超时计时停顿。
- **验证边界**：全部 58 个 `.TcPOU/.TcDUT/.TcGVL/.TcTTO` XML 与 `Untitled1.plcproj` 一一对应校验及 `PumpHmi` 构建检查见本次提交说明；**尚未执行 TwinCAT XAE 全量编译刷新 `.tmc` 或实机验证**。
