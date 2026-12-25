# PLC 架构交互页面

网站根路径与 `/#/capabilities` 显示工业自动化能力图谱首页，顶部导航与完整页脚在所有页面统一显示，备案信息保留。`/capability-map/` 作为独立入口继续可用；PLC 程序架构位于 `/#/plc`，其余能力页面沿用相同导航。

PLC 栏目包含架构总览、单次扫描、Unit ↔ Module 交互、操作流程、框架细化和 PackML 状态机。PackML 提供中英双语状态与命令、筛选、放大、复制和图表下载。原 TwinCAT 官方案例可从 PLC 栏目底部打开。

旧 `/plc-architecture/?view=…` 和 `/packml/` 地址会进入 PLC 的对应视图。旧 `/capability-map/` 能力图谱及其栏目地址继续可用。各入口沿用站点访问门禁。

架构说明的数据和交互位于 `src/plc/`。访客默认阅读仓库发布的版本，不读取或删除浏览器草稿。维护说明时访问 `/#/plc?edit=1`，该模式继续读取既有浏览器草稿；修改后按 Ctrl+S 保存到当前浏览器。切换 PLC 视图会保留维护模式。维护模式只是界面切换，不是访问权限控制；浏览器编辑与仓库源码分别保存。

## 源码与图表维护

以 plc-source/PlcDemo/PlcDemo.plcproj 的 Compile 清单为准。CH1 由逻辑任务直接调用。网页展示 ST 声明和程序，排除任务 XML、空程序、辅助工位骨架与独立的旧通信命令类型。声明区在上，程序区在下，两区独立滚动。拖动分隔条可调整高度，双击恢复默认比例。程序区可切换主程序和各个 Action。只有声明的文件单独显示声明区。案例页和 PackML 参考图独立于这套示例。

同步时替换项目与设备标识、网关地址、端口、从站号和工程 GUID。不要加入运行时文件或实际接线配置。执行 node scripts/extract-plc-source.mjs 重新生成清单和分片，随后更新控制讲解、架构节点、操作流程和站内搜索。

节点 source 使用文件名或文件名加 Action。例如 FB_Chamber.ACT_ManageMode 指向 #/plc?section=plc-source-browser&file=FB_Chamber&part=action-act_managemode。保留原节点 ID 以识别既有浏览器草稿。

依次运行 npm run typecheck、npm run lint、npm test 和 npm run build。网页构建不验证 TwinCAT 编译或现场设备行为。
