import { useState, type KeyboardEvent } from 'react'
import {
  plcChamberModes,
  plcControlDevices,
  plcInterlockPillars,
  plcVerificationSummary,
  type PlcControlDeviceDoc,
} from '../../data/plc-control-design'
import { getPlcSourceFileMeta } from '../../data/plc-source-loader'
import { PlcSourceBrowser } from './PlcSourceBrowser'
import '../../styles/plc-workbench.css'

interface PlcControlWorkbenchProps {
  readonly initialDeviceId?: string
  readonly initialFileId?: string
  readonly initialSectionId?: string
}

function resolveDeviceId(candidate?: string): PlcControlDeviceDoc['id'] {
  const found = plcControlDevices.find((item) => item.id === candidate)
  return found ? found.id : 'panasonic'
}

function resolveFileId(candidate?: string): string {
  if (candidate && getPlcSourceFileMeta(candidate)) return candidate
  return 'FB_AxisPanasonic'
}

export default function PlcControlWorkbench({
  initialDeviceId,
  initialFileId,
  initialSectionId,
}: PlcControlWorkbenchProps) {
  const [activeDeviceId, setActiveDeviceId] = useState<PlcControlDeviceDoc['id']>(() =>
    resolveDeviceId(initialDeviceId),
  )
  const [selectedFileId, setSelectedFileId] = useState<string>(() => resolveFileId(initialFileId))
  const [selectedSectionId, setSelectedSectionId] = useState<string>(initialSectionId ?? 'all')

  const activeDevice =
    plcControlDevices.find((item) => item.id === activeDeviceId) ?? plcControlDevices[0]!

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
            基于 TwinCAT Template Project（Untitled1）真实 ST 源码，按轴控、泵控与阀控拆解调用链、许可边界、通信握手与故障码。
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

      {/* Section 2: PLT chamber manual/auto interlock and cross-task handoff */}
      <section
        id="plc-interlock-handoff"
        className="plc-wb-section"
        aria-labelledby="plc-interlock-title"
      >
        <header className="plc-wb-section__head">
          <div>
            <p className="plc-wb__eyebrow">PLT 腔室 · 互锁与命令交接</p>
            <h2 id="plc-interlock-title">手自动控制权、原位二次确认与跨任务交接</h2>
          </div>
          <p className="plc-wb-section__lead">
            每腔室独立维护 Online / Offline 模式枚举 E_PLTMode，整机按盒调度、腔室按片运行，互不干扰。
          </p>
        </header>

        <div className="plc-mode-card">
          <p className="plc-subhead">E_PLTMode 四态控制权真值表</p>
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

        <div className="plc-pillar-grid">
          {plcInterlockPillars.map((pillar) => (
            <article key={pillar.index} className="plc-pillar-card">
              <header>
                <span className="plc-pillar-card__index">{pillar.index}</span>
                <div>
                  <h3>{pillar.title}</h3>
                  <p translate="no">{pillar.subtitle}</p>
                </div>
              </header>
              <ul>
                {pillar.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              <div className="plc-pillar-card__links">
                {pillar.sourceLinks.map((link) => (
                  <button
                    key={`${link.fileId}-${link.sectionId ?? 'all'}`}
                    type="button"
                    className="plc-inline-link"
                    onClick={() => openSource(link.fileId, link.sectionId ?? 'all')}
                  >
                    {link.label} ↘
                  </button>
                ))}
              </div>
            </article>
          ))}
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
