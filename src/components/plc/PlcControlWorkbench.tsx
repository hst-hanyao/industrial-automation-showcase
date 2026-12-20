import { useState, type KeyboardEvent } from 'react'
import {
  plcChamberModes,
  plcControlDevices,
  plcModuleLayers,
  plcVerificationSummary,
  type PlcControlDeviceDoc,
  type PlcModuleLayerDoc,
} from '../../data/plc-control-design'
import { getPlcSourceFileMeta } from '../../data/plc-source-loader'
import { PlcSourceBrowser } from './PlcSourceBrowser'
import '../../styles/plc-workbench.css'

interface PlcControlWorkbenchProps {
  readonly initialDeviceId?: string
  readonly initialModuleId?: string
  readonly initialFileId?: string
  readonly initialSectionId?: string
}

function resolveDeviceId(candidate?: string): PlcControlDeviceDoc['id'] {
  const found = plcControlDevices.find((item) => item.id === candidate)
  return found ? found.id : 'panasonic'
}

function resolveModuleId(candidate?: string): PlcModuleLayerDoc['id'] {
  const found = plcModuleLayers.find((item) => item.id === candidate)
  return found ? found.id : 'command'
}

function resolveFileId(candidate?: string): string {
  if (candidate && getPlcSourceFileMeta(candidate)) return candidate
  return 'FB_AxisPanasonic'
}

export default function PlcControlWorkbench({
  initialDeviceId,
  initialModuleId,
  initialFileId,
  initialSectionId,
}: PlcControlWorkbenchProps) {
  const [activeDeviceId, setActiveDeviceId] = useState<PlcControlDeviceDoc['id']>(() =>
    resolveDeviceId(initialDeviceId),
  )
  const [activeModuleId, setActiveModuleId] = useState<PlcModuleLayerDoc['id']>(() =>
    resolveModuleId(initialModuleId),
  )
  const [selectedFileId, setSelectedFileId] = useState<string>(() => resolveFileId(initialFileId))
  const [selectedSectionId, setSelectedSectionId] = useState<string>(initialSectionId ?? 'all')

  const activeDevice =
    plcControlDevices.find((item) => item.id === activeDeviceId) ?? plcControlDevices[0]!
  const activeModule =
    plcModuleLayers.find((item) => item.id === activeModuleId) ?? plcModuleLayers[0]!

  const openSource = (fileId: string, sectionId = 'all', scroll = true) => {
    if (!getPlcSourceFileMeta(fileId)) return
    setSelectedFileId(fileId)
    setSelectedSectionId(sectionId)
    if (scroll && typeof document !== 'undefined') {
      const target = document.getElementById('plc-source-browser')
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
  }

  const onDeviceTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    const index = plcControlDevices.findIndex((item) => item.id === activeDevice.id)
    const nextIndex =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? plcControlDevices.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : -1) + plcControlDevices.length) %
            plcControlDevices.length
    const next = plcControlDevices[nextIndex]
    if (!next) return
    setActiveDeviceId(next.id)
    event.currentTarget.querySelector<HTMLButtonElement>(`#plc-fb-tab-${next.id}`)?.focus()
  }

  const onModuleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    const index = plcModuleLayers.findIndex((item) => item.id === activeModule.id)
    const nextIndex =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? plcModuleLayers.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : -1) + plcModuleLayers.length) %
            plcModuleLayers.length
    const next = plcModuleLayers[nextIndex]
    if (!next) return
    setActiveModuleId(next.id)
    event.currentTarget.querySelector<HTMLButtonElement>(`#plc-mod-tab-${next.id}`)?.focus()
  }

  return (
    <div className="plc-workbench">
      {/* Section 1: Control-layer equipment function block design */}
      <section
        id="plc-control-design"
        className="plc-wb-section"
        aria-labelledby="plc-control-design-title"
      >
        <header className="plc-wb-section__head">
          <div>
            <p className="plc-wb__eyebrow">CONTROL 层 · 设备功能块设计</p>
            <h2 id="plc-control-design-title">四类设备功能块与四类阀门设计解析</h2>
          </div>
          <p className="plc-wb-section__lead">
            基于 TwinCAT 3 脱敏示例工程（PlcDemo）ST 源码，按轴控、泵控与阀控拆解调用链、许可边界、通信握手与故障码。
          </p>
        </header>

        <div
          className="plc-device-tabs"
          role="tablist"
          aria-label="Control 层设备功能块选择"
          onKeyDown={onDeviceTabKeyDown}
        >
          {plcControlDevices.map((device) => {
            const isActive = device.id === activeDevice.id
            return (
              <button
                key={device.id}
                type="button"
                role="tab"
                id={`plc-fb-tab-${device.id}`}
                aria-controls="plc-fb-panel"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                className={isActive ? 'is-active' : undefined}
                onClick={() => setActiveDeviceId(device.id)}
              >
                <span aria-hidden="true">{device.order}</span>
                <b>{device.shortName}</b>
              </button>
            )
          })}
        </div>

        <article
          id="plc-fb-panel"
          className="plc-device-panel"
          role="tabpanel"
          aria-labelledby={`plc-fb-tab-${activeDevice.id}`}
          tabIndex={0}
          key={activeDevice.id}
        >
          <div className="plc-device-hero">
            <div className="plc-device-hero__copy">
              <div className="plc-device-hero__fbs" translate="no">
                {activeDevice.fbNames.map((name) => (
                  <code key={name}>{name}</code>
                ))}
              </div>
              <h3>{activeDevice.name}</h3>
              <p className="plc-device-hero__tagline">{activeDevice.tagline}</p>
              <p className="plc-device-hero__summary">{activeDevice.summary}</p>
            </div>
            <dl className="plc-device-facts">
              <div>
                <dt>工程实例</dt>
                <dd translate="no">{activeDevice.instances}</dd>
              </div>
              <div>
                <dt>运行任务</dt>
                <dd>{activeDevice.taskCycle}</dd>
              </div>
              <div>
                <dt>总线 / 协议</dt>
                <dd>{activeDevice.protocol}</dd>
              </div>
            </dl>
          </div>

          <div className="plc-chain-strip" aria-label="命令与状态调用链">
            <p className="plc-subhead">调用与交接链路</p>
            <ol className="plc-chain-list">
              {activeDevice.callChain.map((item) => (
                <li key={item.step} className="plc-chain-step">
                  <span className="plc-chain-step__num">{item.step}</span>
                  <div>
                    <strong translate="no">{item.label}</strong>
                    <p>{item.detail}</p>
                  </div>
                  {item.fileId ? (
                    <button
                      type="button"
                      className="plc-inline-link"
                      onClick={() => openSource(item.fileId!)}
                    >
                      看源码 ↘
                    </button>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>

          <div className="plc-highlight-grid">
            {activeDevice.highlights.map((item) => (
              <div key={item.title} className="plc-highlight-card">
                <h4>{item.title}</h4>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="plc-device-bottom">
            <div className="plc-ref-card">
              <p className="plc-subhead">{activeDevice.referenceTitle}</p>
              <div className="plc-table-wrap">
                <table className="plc-table">
                  <thead>
                    <tr>
                      <th>对象 / 操作</th>
                      <th>地址 / 类型 / 指令</th>
                      <th>关键语义</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeDevice.referenceRows.map((row) => (
                      <tr key={row.item}>
                        <td translate="no"><code>{row.item}</code></td>
                        <td translate="no">{row.spec}</td>
                        <td>{row.behavior}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="plc-err-card">
              <p className="plc-subhead">故障码速查</p>
              <ul className="plc-err-list">
                {activeDevice.errorCodes.map((err) => (
                  <li key={err.code}>
                    <code translate="no">{err.code}</code>
                    <span>{err.meaning}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="plc-source-links" role="group" aria-label="直达对应源码">
            <span>直达源码：</span>
            {activeDevice.sourceLinks.map((link) => (
              <button
                key={`${link.fileId}-${link.sectionId ?? 'all'}`}
                type="button"
                className="plc-source-jump"
                onClick={() => openSource(link.fileId, link.sectionId ?? 'all')}
              >
                {link.label} <span aria-hidden="true">↘</span>
              </button>
            ))}
          </div>
        </article>
      </section>

      {/* Section 2: Command, Manual, Interlock, and StatePublish module layers */}
      <section
        id="plc-interlock-handoff"
        className="plc-wb-section"
        aria-labelledby="plc-interlock-title"
      >
        <header className="plc-wb-section__head">
          <div>
            <p className="plc-wb__eyebrow">工艺腔室 · 七大核心模块与整机映射</p>
            <h2 id="plc-interlock-title">命令、Alarm、手动、Interlock、Auto、状态发布与整机 I/O 映射</h2>
          </div>
          <p className="plc-wb-section__lead">
            按实际扫描顺序拆解上位机命令采样、ABCD 四层 64 路报警检测、手动互斥转发、逐动作互锁、自动流程示例、整包状态发布与整机 0..16 防越界映射。
          </p>
        </header>

        <div
          className="plc-device-tabs"
          role="tablist"
          aria-label="腔室核心模块层选择"
          onKeyDown={onModuleTabKeyDown}
        >
          {plcModuleLayers.map((mod) => {
            const isActive = mod.id === activeModule.id
            return (
              <button
                key={mod.id}
                type="button"
                role="tab"
                id={`plc-mod-tab-${mod.id}`}
                aria-controls="plc-module-panel"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                className={isActive ? 'is-active' : undefined}
                onClick={() => setActiveModuleId(mod.id)}
              >
                <span aria-hidden="true">{mod.order}</span>
                <b>{mod.shortName}</b>
              </button>
            )
          })}
        </div>

        <article
          id="plc-module-panel"
          className="plc-device-panel"
          role="tabpanel"
          aria-labelledby={`plc-mod-tab-${activeModule.id}`}
          tabIndex={0}
          key={activeModule.id}
        >
          <div className="plc-device-hero">
            <div className="plc-device-hero__copy">
              <div className="plc-device-hero__fbs" translate="no">
                {activeModule.fbNames.map((name) => (
                  <code key={name}>{name}</code>
                ))}
              </div>
              <h3>{activeModule.name}</h3>
              <p className="plc-device-hero__tagline">{activeModule.tagline}</p>
              <p className="plc-device-hero__summary">{activeModule.summary}</p>
            </div>
            <dl className="plc-device-facts">
              <div>
                <dt>工程实例 / 变量</dt>
                <dd translate="no">{activeModule.instances}</dd>
              </div>
              <div>
                <dt>运行周期</dt>
                <dd>{activeModule.taskCycle}</dd>
              </div>
              <div>
                <dt>覆盖范围</dt>
                <dd>{activeModule.scope}</dd>
              </div>
            </dl>
          </div>

          <div className="plc-chain-strip" aria-label="模块处理链路">
            <p className="plc-subhead">处理与交接顺序</p>
            <ol className="plc-chain-list">
              {activeModule.callChain.map((item) => (
                <li key={item.step} className="plc-chain-step">
                  <span className="plc-chain-step__num">{item.step}</span>
                  <div>
                    <strong translate="no">{item.label}</strong>
                    <p>{item.detail}</p>
                  </div>
                  {item.fileId ? (
                    <button
                      type="button"
                      className="plc-inline-link"
                      onClick={() => openSource(item.fileId!)}
                    >
                      看源码 ↘
                    </button>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>

          <div className="plc-highlight-grid">
            {activeModule.highlights.map((item) => (
              <div key={item.title} className="plc-highlight-card">
                <h4>{item.title}</h4>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="plc-device-bottom">
            <div className="plc-ref-card">
              <p className="plc-subhead">{activeModule.referenceTitle}</p>
              <div className="plc-table-wrap">
                <table className="plc-table">
                  <thead>
                    <tr>
                      <th>对象 / 槽位</th>
                      <th>来源 / 规模</th>
                      <th>核心行为与规则</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeModule.referenceRows.map((row) => (
                      <tr key={row.item}>
                        <td translate="no"><code>{row.item}</code></td>
                        <td translate="no">{row.spec}</td>
                        <td>{row.behavior}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="plc-err-card">
              <p className="plc-subhead">边界与约束</p>
              <ul className="plc-boundary-list">
                {activeModule.boundaries.map((boundary) => (
                  <li key={boundary.label}>
                    <strong>{boundary.label}</strong>
                    <span>{boundary.detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="plc-source-links" role="group" aria-label="直达模块源码">
            <span>直达源码：</span>
            {activeModule.sourceLinks.map((link) => (
              <button
                key={`${link.fileId}-${link.sectionId ?? 'all'}`}
                type="button"
                className="plc-source-jump"
                onClick={() => openSource(link.fileId, link.sectionId ?? 'all')}
              >
                {link.label} <span aria-hidden="true">↘</span>
              </button>
            ))}
          </div>
        </article>

        <div className="plc-mode-card plc-mode-card--spaced">
          <p className="plc-subhead">E_ChamberMode 四态控制权真值表（各腔室独立维护，整机按盒调度、腔室按片运行）</p>
          <div className="plc-table-wrap">
            <table className="plc-table plc-table--modes">
              <thead>
                <tr>
                  <th>腔室模式</th>
                  <th>bOffline</th>
                  <th>bOnline</th>
                  <th>bManualLicensing</th>
                  <th>本地手动命令</th>
                  <th>原位确认 Reset</th>
                  <th>本地单次启动</th>
                  <th>停止入口</th>
                </tr>
              </thead>
              <tbody>
                {plcChamberModes.map((row) => (
                  <tr key={row.mode}>
                    <td><strong>{row.mode}</strong></td>
                    <td translate="no"><code>{row.offline}</code></td>
                    <td translate="no"><code>{row.online}</code></td>
                    <td translate="no"><code>{row.manualLicensing}</code></td>
                    <td>{row.manualCmd}</td>
                    <td>{row.homeReset}</td>
                    <td>{row.singleStart}</td>
                    <td>{row.stopEntry}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="plc-verify-note" aria-label="代码验证范围说明">
          <div className="plc-verify-note__head">
            <strong>代码检查与验证范围</strong>
            <span translate="no">{plcVerificationSummary.baseline}</span>
          </div>
          <ul>
            {plcVerificationSummary.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </aside>
      </section>

      {/* Section 3: Full PLC source browser */}
      <section
        id="plc-source-browser"
        className="plc-wb-section"
        aria-labelledby="plc-source-browser-title"
      >
        <PlcSourceBrowser
          selectedFileId={selectedFileId}
          selectedSectionId={selectedSectionId}
          onSelectFile={(fileId, sectionId) => openSource(fileId, sectionId ?? 'all', false)}
        />
      </section>
    </div>
  )
}
