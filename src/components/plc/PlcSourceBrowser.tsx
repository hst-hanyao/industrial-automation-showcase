import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  getPlcSourceFileMeta,
  loadPlcSourceFile,
  plcSourceManifest,
  type PlcSourceFileContent,
  type PlcSourceGroupId,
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
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copying' | 'copied' | 'failed'>('idle')
  const codeScrollRef = useRef<HTMLDivElement>(null)
  const copyTimerRef = useRef<number | undefined>(undefined)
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

  useEffect(() => () => window.clearTimeout(copyTimerRef.current), [])

  const isCurrentLoaded = loadState !== null && loadState.fileId === selectedMeta?.id
  const loading = Boolean(selectedMeta?.id) && !isCurrentLoaded
  const loadError = isCurrentLoaded ? loadState.error : null
  const activeFile = isCurrentLoaded ? loadState.content : null

  const activeSection = useMemo(() => {
    if (!activeFile) return null
    if (selectedSectionId === 'all') return activeFile.allSection
    return (
      activeFile.sections.find((section) => section.id === selectedSectionId) ??
      activeFile.allSection
    )
  }, [activeFile, selectedSectionId])

  useEffect(() => {
    codeScrollRef.current?.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [activeFile?.meta.id, activeSection?.id])

  const sectionTabs = useMemo(() => {
    if (!selectedMeta) return []
    if (selectedMeta.sections.length <= 1) {
      return selectedMeta.sections.map((sec) => ({
        id: sec.id,
        label: sec.label,
        lineCount: sec.lineCount,
      }))
    }
    return [
      { id: 'all', label: '完整源码', lineCount: selectedMeta.lineCount },
      ...selectedMeta.sections.map((sec) => ({
        id: sec.id,
        label: sec.label,
        lineCount: sec.lineCount,
      })),
    ]
  }, [selectedMeta])

  const effectiveSectionId =
    selectedMeta && selectedMeta.sections.length <= 1
      ? (selectedMeta.sections[0]?.id ?? 'all')
      : selectedSectionId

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
    if (!activeFile || !activeSection) return
    const extension = activeSection.language === 'xml' ? 'xml' : 'st'
    const suffix = activeSection.id === 'all' ? '' : `-${activeSection.id.replace(/[^a-z0-9_-]/gi, '')}`
    const blob = new Blob([activeSection.lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${activeFile.meta.id}${suffix}.${extension}`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const handleGroupChange = (nextGroup: 'all' | PlcSourceGroupId) => {
    setGroupFilter(nextGroup)
  }

  const { snapshot } = plcSourceManifest

  return (
    <div className="plc-source-browser">
      <div className="plc-source-browser__header">
        <div>
          <p className="plc-wb__eyebrow">脱敏源码与任务配置 · IEC 61131-3 ST</p>
          <h3 id="plc-source-browser-title">TwinCAT PLC 工程源码浏览器</h3>
        </div>
        <p className="plc-source-browser__meta" translate="no">
          {snapshot.project} · 基线 {snapshot.revision} · {snapshot.fileCount} 个文件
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
          onChange={(event) => onSelectFile(event.currentTarget.value, 'all')}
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
                      onClick={() => onSelectFile(file.id, 'all')}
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
              <strong translate="no">{selectedMeta?.name ?? '未选择文件'}</strong>
              <span translate="no">{selectedMeta ? `PlcDemo/${selectedMeta.path}` : ''}</span>
            </div>
            <div className="plc-code-pane__actions">
              <button
                type="button"
                className="hmi-reader-button"
                onClick={() => { void handleCopy() }}
                disabled={!activeSection || copyStatus === 'copying'}
              >
                复制代码
              </button>
              <button
                type="button"
                className="hmi-reader-button"
                aria-pressed={wrap}
                onClick={() => setWrap((prev) => !prev)}
              >
                自动换行 {wrap ? '开' : '关'}
              </button>
              <button
                type="button"
                className="hmi-reader-button"
                onClick={handleDownload}
                disabled={!activeSection}
              >
                下载 {activeSection?.language === 'xml' ? '.xml' : '.st'}
              </button>
            </div>
          </header>

          {selectedMeta?.summary ? (
            <p className="plc-code-pane__summary">{selectedMeta.summary}</p>
          ) : null}

          {sectionTabs.length > 0 ? (
            <div className="plc-section-tabs" role="tablist" aria-label="源码段落切换">
              {sectionTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={effectiveSectionId === tab.id}
                  className={effectiveSectionId === tab.id ? 'is-active' : undefined}
                  onClick={() => {
                    setCopyStatus('idle')
                    if (selectedMeta) onSelectFile(selectedMeta.id, tab.id)
                  }}
                >
                  <span translate="no">{tab.label}</span>
                  <small>{tab.lineCount}</small>
                </button>
              ))}
            </div>
          ) : null}

          {copyStatus !== 'idle' ? (
            <p className="plc-code-pane__feedback" role="status" aria-live="polite">
              {copyStatus === 'copied'
                ? '已复制当前段落的示例代码'
                : copyStatus === 'failed'
                  ? '复制失败，请手动选中或点击下载'
                  : '正在复制…'}
            </p>
          ) : null}

          <div
            ref={codeScrollRef}
            className="plc-code-pane__scroll"
            tabIndex={0}
            role="region"
            aria-label={`${selectedMeta?.name ?? 'PLC'} 源码，可滚动查看`}
          >
            {loading && !activeSection ? (
              <p className="plc-code-pane__status" role="status">正在加载源码分片…</p>
            ) : loadError ? (
              <p className="plc-code-pane__status is-error" role="alert">{loadError}</p>
            ) : activeSection ? (
              <SourceCode snippet={activeSection} wrap={wrap} />
            ) : (
              <p className="plc-code-pane__status" role="status">准备加载 {selectedMeta?.name ?? '源码'}…</p>
            )}
          </div>

          <footer className="plc-code-pane__foot">
            <span>脱敏后的 TwinCAT 3 示例源码保存在仓库 <code>plc-source/PlcDemo/</code></span>
            <span>{activeSection ? `${activeSection.lines.length} 行` : `${selectedMeta?.lineCount ?? 0} 行`}</span>
          </footer>
        </div>
      </div>
    </div>
  )
}
