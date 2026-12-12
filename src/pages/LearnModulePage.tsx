import { useRef } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { practiceLinks } from '../lib/notes/types'
import { IntentLink } from '../components/IntentLink'
import { NoteCard } from '../components/learn/NoteCard'
import { usePageMeta } from '../hooks/usePageMeta'
import { getPublishedNotes, searchNotes } from '../lib/notes/catalog'
import { getNoteModule, isNoteModuleId, noteModules } from '../lib/notes/types'
import { useScrollChoreography } from '../features/motion/useScrollChoreography'
import '../styles/learn.css'

export default function LearnModulePage() {
  const { moduleId: rawModuleId } = useParams()
  const rootRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const valid = rawModuleId !== undefined && isNoteModuleId(rawModuleId)
  const module = valid ? getNoteModule(rawModuleId) : undefined
  const notes = module ? searchNotes(getPublishedNotes(module.id), query) : []

  usePageMeta(module ? module.name : '学习模块不存在', headingRef)
  useScrollChoreography(rootRef)

  function updateQuery(value: string) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set('q', value)
    else next.delete('q')
    setSearchParams(next, { replace: true })
  }

  if (!module) {
    return (
      <main ref={rootRef} id="main-content" className="learn-page learn-page--empty" tabIndex={-1}>
        <section className="learn-empty" role="status">
          <p className="eyebrow">未找到模块</p>
          <h1 ref={headingRef} tabIndex={-1}>学习模块不存在</h1>
          <p>请从学习记录总览重新选择模块。</p>
          <IntentLink className="secondary-action" to="/learn">返回学习记录</IntentLink>
        </section>
      </main>
    )
  }

  return (
    <main
      ref={rootRef}
      id="main-content"
      className="learn-page learn-page--module"
      tabIndex={-1}
      style={{ '--note-accent': module.accent } as React.CSSProperties}
    >
      <section className="learn-hero learn-hero--module">
        <div className="learn-hero__copy">
          <nav className="learn-breadcrumb" aria-label="面包屑">
            <IntentLink to="/learn">学习记录</IntentLink>
            <span aria-hidden="true">/</span>
            <span>{module.shortName}</span>
          </nav>
          <p className="eyebrow">模块笔记 · {module.shortName}</p>
          <h1 ref={headingRef} tabIndex={-1}>{module.name}</h1>
          <p className="learn-hero__lead">{module.description} 当前共 {notes.length} 篇已发布文章。</p>
          <div className="learn-hero__actions">
            <IntentLink className="primary-action" to={practiceLinks[module.id].to}>{practiceLinks[module.id].title} ↗</IntentLink>
            <IntentLink className="secondary-action" to="/electrical"><span>电气选型与制图</span><span aria-hidden="true">↗</span></IntentLink>
          </div>
        </div>
        <div className="learn-hero__index" aria-hidden="true">
          <span>{String(noteModules.indexOf(module) + 1).padStart(2, '0')}</span>
          <i />
          <small>模块</small>
        </div>
      </section>

      <section className="note-list-section" aria-labelledby="module-note-title" data-motion-reveal>
        <header className="learn-section__header">
          <div>
            <p className="eyebrow">已发布的文章</p>
            <h2 id="module-note-title">{module.shortName}文章列表</h2>
          </div>
          <p>{notes.length} 条结果</p>
        </header>
        <label className="note-search note-search--wide">
          <span>搜索本模块笔记</span>
          <input
            type="search"
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            placeholder="输入标题、摘要或标签"
          />
        </label>
        {notes.length > 0 ? (
          <div className="note-grid">
            {notes.map((note) => <NoteCard key={`${note.moduleId}/${note.slug}`} note={note} />)}
          </div>
        ) : (
          <div className="learn-empty" role="status">
            <h3>{query ? '没有匹配的学习笔记' : '本模块暂无已发布文章'}</h3>
            <p>{query ? '请尝试其他关键词，或清空搜索后查看全部文章。' : '文章发布后会在这里自动出现。'}</p>
            {query ? <button type="button" className="secondary-action" onClick={() => updateQuery('')}>清空搜索</button> : null}
          </div>
        )}
      </section>
    </main>
  )
}
