import { ArrowUpRight, CornerDownLeft, Search, X } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { siteAsset } from '../lib/media'
import { searchSite, type SearchHit } from '../lib/search-index'
import '../styles/command-palette.css'

export default function CommandPalette({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const results = searchSite(query)
  const id = useId()
  const navigate = useNavigate()

  useLayoutEffect(() => {
    const modal = dialog.current
    if (!modal) return
    const previous = document.activeElement
    modal.showModal()
    return () => {
      modal.close()
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    document.getElementById(id + '-' + active)?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [active, id, query])

  function choose(item?: SearchHit) {
    if (!item) return
    dialog.current?.close()
    onClose()
    if (item.external) window.location.assign(siteAsset(item.to))
    else void navigate(item.to)
  }

  return (
    <dialog ref={dialog} aria-label="站内搜索" className="command-palette"
      onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div>
        <div className="command-input">
          <Search size={20} />
          <input type="text" role="combobox" aria-expanded="true" aria-controls={id}
            aria-activedescendant={results.length ? id + '-' + active : undefined} aria-autocomplete="list"
            aria-label="搜索工程内容" placeholder="搜索页面、案例和学习笔记" value={query}
            onChange={e => { setQuery(e.target.value); setActive(0) }}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing || !results.length) return
              if (e.key === 'Enter') {
                e.preventDefault()
                choose(results[active])
                return
              }
              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
              e.preventDefault()
              setActive((active + (e.key === 'ArrowUp' ? -1 : 1) + results.length) % results.length)
            }} />
          <button type="button" onClick={onClose} aria-label="关闭搜索"><X size={18} /></button>
        </div>
        <div role="listbox" aria-label="搜索结果" id={id}>
          {results.map((result, i) => (
            <div role="option" key={result.to} id={id + '-' + i} aria-selected={i === active}
              onMouseDown={e => e.preventDefault()} onClick={() => choose(result)}>
              <small>{result.group}</small>
              <span>{result.title}</span>
              {result.external ? <ArrowUpRight size={16} /> : <CornerDownLeft size={16} />}
            </div>
          ))}
        </div>
        {!results.length && <p role="status">没有匹配结果，试试“PLC”或“视觉”。</p>}
        <footer><kbd>↑</kbd><kbd>↓</kbd> 选择 <kbd>Enter</kbd> 打开 <kbd>Esc</kbd> 关闭</footer>
      </div>
    </dialog>
  )
}
