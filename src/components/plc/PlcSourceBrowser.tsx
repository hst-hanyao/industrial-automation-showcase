import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  getPlcSourceFileMeta,
  loadPlcSourceFile,
  plcSourceManifest,
  type PlcSourceFileContent,
  type PlcSourceGroupId,
  type PlcSourceSectionContent,
} from '../../data/plc-source-loader'
import { SourceCode } from '../SourceCode'
import '../../styles/hmi-source.css'

interface PlcSourceBrowserProps {
  readonly selectedFileId: string
  readonly selectedSectionId: string
  readonly onSelectFile: (fileId: string, sectionId?: string) => void
}

export function PlcSourceBrowser({
  selectedFileId,
  selectedSectionId,
  onSelectFile,
}: PlcSourceBrowserProps) {
  const [groupFilter, setGroupFilter] = useState<'all' | PlcSourceGroupId>('all')
  const [query, setQuery] = useState('')
  const [loadState, setLoadState] = useState<{
    readonly fileId: string
    readonly content: PlcSourceFileContent | null
    readonly error: string | null
  } | null>(null)
  const [wrap, setWrap] = useState(false)
  const searchId = useId()
  const pickerId = useId()

  const selectedMeta = getPlcSourceFileMeta(selectedFileId) ?? plcSourceManifest.files[0]

  const filteredFiles = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return plcSourceManifest.files.filter((file) => {
      if (groupFilter !== 'all' && file.group !== groupFilter) return false
      if (!keyword) return true
      const sectionNames = file.sections.map((section) => section.label).join(' ')
      return `${file.name} ${file.path} ${file.summary} ${sectionNames}`.toLowerCase().includes(keyword)
    })
  }, [groupFilter, query])

  useEffect(() => {
    const targetId = selectedMeta?.id
    if (!targetId) return
    let cancelled = false
    void loadPlcSourceFile(targetId)
      .then((content) => {
        if (cancelled) return
        setLoadState({
          fileId: targetId,
          content: content ?? null,
          error: content ? null : `未找到源码文件：${targetId}`,
        })
      })
      .catch(() => {
        if (cancelled) return
        setLoadState({
          fileId: targetId,
          content: null,
          error: '源码分片加载失败，请重试。',
        })
      })
    return () => {
      cancelled = true
    }
  }, [selectedMeta?.id])

  const isCurrentLoaded = loadState !== null && loadState.fileId === selectedMeta?.id
  const loading = Boolean(selectedMeta?.id) && !isCurrentLoaded
  const loadError = isCurrentLoaded ? loadState.error : null
  const activeFile = isCurrentLoaded ? loadState.content : null

  if (!selectedMeta) return <p role="status">暂无 PLC 源码</p>
  const sections = selectedMeta.sections
  const declaration = sections.find(section => section.id === 'declaration')
  const programs = sections.filter(section => section.id !== 'declaration')
  const program = programs.find(part => part.id === selectedSectionId) ?? programs[0]
  const panelProps = { fileId: selectedMeta.id, wrap, loading, loadError }

  const handleGroupChange = (nextGroup: 'all' | PlcSourceGroupId) => {
    setGroupFilter(nextGroup)
  }

  const { snapshot } = plcSourceManifest

  return (
    <div className="plc-source-browser">
      <div className="plc-source-browser__header">
        <div>
          <p className="plc-wb__eyebrow">IEC 61131-3 · Structured Text</p>
          <h3 id="plc-source-browser-title">TwinCAT PLC 源码</h3>
        </div>
        <p className="plc-source-browser__meta" translate="no">
          脱敏示例 · {snapshot.fileCount} 个文件
        </p>
      </div>

      <div className="plc-source-controls">
        <div className="plc-source-groups" role="group" aria-label="按模块筛选 PLC 源码">
          <button
            type="button"
            className="plc-chip"
            aria-pressed={groupFilter === 'all'}
            onClick={() => handleGroupChange('all')}
          >
            全部 <span>{plcSourceManifest.files.length}</span>
          </button>
          {plcSourceManifest.groups.map((group) => {
            const count = plcSourceManifest.files.filter((file) => file.group === group.id).length
            return (
              <button
                key={group.id}
                type="button"
                className="plc-chip"
                aria-pressed={groupFilter === group.id}
                onClick={() => handleGroupChange(group.id)}
              >
                {group.shortLabel} <span>{count}</span>
              </button>
            )
          })}
        </div>

        <div className="plc-source-search">
          <label htmlFor={searchId}>筛选文件</label>
          <input
            id={searchId}
            type="search"
            value={query}
            placeholder="按文件名、功能或 Action 过滤…"
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        </div>
      </div>

      <div className="plc-source-mobile-picker">
        <label htmlFor={pickerId}>选择源码文件（{filteredFiles.length}）</label>
        <select
          id={pickerId}
          value={selectedMeta?.id ?? ''}
          onChange={(event) => onSelectFile(event.currentTarget.value, 'declaration')}
        >
          {filteredFiles.length === 0 ? (
            <option value={selectedMeta?.id ?? ''}>无匹配文件</option>
          ) : (
            filteredFiles.map((file) => (
              <option key={file.id} value={file.id}>
                {file.name} ({file.lineCount} 行)
              </option>
            ))
          )}
        </select>
      </div>

      <div className="plc-source-layout">
        <aside className="plc-source-tree" aria-label="PLC 源码文件列表">
          <div className="plc-source-tree__head">
            <span>文件列表</span>
            <small>{filteredFiles.length} / {plcSourceManifest.files.length}</small>
          </div>
          {filteredFiles.length === 0 ? (
            <p className="plc-source-tree__empty">没有匹配当前筛选条件的文件。</p>
          ) : (
            <ul className="plc-source-tree__list">
              {filteredFiles.map((file) => {
                const isActive = file.id === selectedMeta?.id
                return (
                  <li key={file.id}>
                    <button
                      type="button"
                      className={`plc-file-btn${isActive ? ' is-active' : ''}`}
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => onSelectFile(file.id, 'declaration')}
                    >
                      <span className="plc-file-btn__top">
                        <strong translate="no">{file.name}</strong>
                        <small>{file.lineCount} 行</small>
                      </span>
                      <span className="plc-file-btn__desc">{file.summary}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </aside>

        <div className="plc-code-pane">
          <header className="plc-code-pane__head">
            <div>
              <strong translate="no">{selectedMeta.name}</strong>
              <span>{plcSourceManifest.groups.find(group => group.id === selectedMeta.group)?.label}</span>
            </div>
            <button
              type="button"
              className="hmi-reader-button"
              aria-pressed={wrap}
              onClick={() => setWrap(prev => !prev)}
            >
              自动换行 {wrap ? '开' : '关'}
            </button>
          </header>

          {selectedMeta.summary ? (
            <p className="plc-code-pane__summary">{selectedMeta.summary}</p>
          ) : null}

          <SourceSplit
            declaration={declaration && (
              <SourcePanel
                key={selectedMeta.id}
                {...panelProps}
                label="声明区"
                activeSection={activeFile?.sections.find(part => part.id === declaration.id)}
              />
            )}
            program={program && (
              <SourcePanel
                key={selectedMeta.id + '/' + program.id}
                {...panelProps}
                label="程序区"
                activeSection={activeFile?.sections.find(part => part.id === program.id)}
              >
                {programs.length > 1 && (
                  <select
                    aria-label="程序段"
                    value={program.id}
                    onChange={event => onSelectFile(selectedMeta.id, event.currentTarget.value)}
                  >
                    {programs.map(part => (
                      <option key={part.id} value={part.id}>
                        {part.id === 'implementation' ? '主程序' : part.label}
                      </option>
                    ))}
                  </select>
                )}
              </SourcePanel>
            )}
          />

          <footer className="plc-code-pane__foot">
            <span>脱敏后的 TwinCAT 3 示例源码保存在仓库 <code>plc-source/PlcDemo/</code></span>
            <span>共 {selectedMeta.lineCount} 行</span>
          </footer>
        </div>
      </div>
    </div>
  )
}

const defaultSplit = 40
const minSplit = 25
const maxSplit = 75

function SourceSplit({ declaration, program }: { declaration: ReactNode, program: ReactNode }) {
  const [split, setSplit] = useState(defaultSplit)
  const drag = useRef<{ y: number, start: number, height: number } | null>(null)
  const declarationId = useId()
  const resize = (value: number) => setSplit(Math.max(minSplit, Math.min(maxSplit, value)))

  return (
    <div
      className="plc-editor"
      style={{ gridTemplateRows: program ? split + 'fr auto ' + (100 - split) + 'fr' : '1fr' }}
    >
      <div id={declarationId} className="plc-editor__panel">{declaration}</div>
      {program && (
        <>
          <div
            className="plc-editor__splitter"
            role="separator"
            tabIndex={0}
            aria-label="调整声明区高度"
            aria-controls={declarationId}
            aria-orientation="horizontal"
            aria-valuemin={minSplit}
            aria-valuemax={maxSplit}
            aria-valuenow={Math.round(split)}
            aria-valuetext={Math.round(split) + '%'}
            title="上下拖动调整高度，双击恢复默认比例"
            onPointerDown={event => {
              const bar = event.currentTarget
              if (event.button !== 0 || !event.isPrimary || !bar.parentElement) return
              bar.setPointerCapture(event.pointerId)
              drag.current = { y: event.clientY, start: split, height: bar.parentElement.clientHeight - bar.offsetHeight }
            }}
            onPointerMove={event => {
              if (!drag.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return
              const { y, start, height } = drag.current
              resize(start + (event.clientY - y) * 100 / height)
            }}
            onLostPointerCapture={() => { drag.current = null }}
            onDoubleClick={() => setSplit(defaultSplit)}
            onKeyDown={event => {
              switch (event.key) {
                case 'ArrowUp': resize(split - 5); break
                case 'ArrowDown': resize(split + 5); break
                case 'Home': resize(minSplit); break
                case 'End': resize(maxSplit); break
                default: return
              }
              event.preventDefault()
            }}
          />
          <div className="plc-editor__panel">{program}</div>
        </>
      )}
    </div>
  )
}

interface SourcePanelProps {
  fileId: string
  label: string
  activeSection?: PlcSourceSectionContent
  wrap: boolean
  loading: boolean
  loadError: string | null
  children?: ReactNode
}

function SourcePanel({ fileId, label, activeSection, wrap, loading, loadError, children }: SourcePanelProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copying' | 'copied' | 'failed'>('idle')
  const copyTimerRef = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(copyTimerRef.current), [])

  const handleCopy = async () => {
    if (!activeSection) return
    window.clearTimeout(copyTimerRef.current)
    setCopyStatus('copying')
    try {
      await navigator.clipboard.writeText(activeSection.lines.join('\n'))
      setCopyStatus('copied')
    } catch {
      setCopyStatus('failed')
    }
    copyTimerRef.current = window.setTimeout(() => setCopyStatus('idle'), 3500)
  }

  const handleDownload = () => {
    if (!activeSection) return
    const suffix = activeSection.id.replace(/[^a-z0-9_-]/gi, '')
    const blob = new Blob([activeSection.lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileId + '-' + suffix + '.st'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <div className="plc-editor__toolbar">
        <strong>{label}</strong>
        {children}
        <div className="plc-code-pane__actions">
          <button
            type="button"
            className="hmi-reader-button"
            aria-label={'复制' + label + '代码'}
            onClick={() => { void handleCopy() }}
            disabled={!activeSection || copyStatus === 'copying'}
          >
            <span role="status">
              {copyStatus === 'copied' ? '已复制' : copyStatus === 'failed' ? '复制失败' : '复制'}
            </span>
          </button>
          <button
            type="button"
            className="hmi-reader-button"
            aria-label={'下载' + label + ' .st'}
            onClick={handleDownload}
            disabled={!activeSection}
          >
            下载 .st
          </button>
        </div>
      </div>
      <div className="plc-code-pane__scroll" tabIndex={0} role="region" aria-label={fileId + ' ' + label}>
        {loading ? (
          <p className="plc-code-pane__status" role="status">正在加载源码…</p>
        ) : loadError ? (
          <p className="plc-code-pane__status is-error" role="alert">{loadError}</p>
        ) : activeSection && (
          <SourceCode snippet={activeSection} wrap={wrap} />
        )}
      </div>
    </>
  )
}
