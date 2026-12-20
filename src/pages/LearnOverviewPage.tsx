import { useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { IntentLink } from '../components/IntentLink'
import { NoteCard } from '../components/learn/NoteCard'
import { usePageMeta } from '../hooks/usePageMeta'
import { getPublishedNotes, getPublishedNoteCount, searchNotes } from '../lib/notes/catalog'
import { getNoteModule, isNoteModuleId, noteModules, type NoteModuleId } from '../lib/notes/types'
import { useScrollChoreography } from '../features/motion/useScrollChoreography'
import '../styles/learn.css'

function getModuleParam(value: string | null): NoteModuleId | undefined {
  return value && isNoteModuleId(value) ? value : undefined
}

export default function LearnOverviewPage() {
  const rootRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const rawModule = searchParams.get('module')
  const moduleId = getModuleParam(rawModule)
  const query = searchParams.get('q') ?? ''
  const invalidModule = rawModule !== null && moduleId === undefined
  const notes = searchNotes(getPublishedNotes(moduleId), query)
  const tags = [...new Set(getPublishedNotes(moduleId).flatMap(note => note.tags))]
  const total = getPublishedNoteCount()

  usePageMeta('工程学习笔记', headingRef)
  useScrollChoreography(rootRef)

  function updateParams(key: string, value: string) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  return (
    <main ref={rootRef} id="main-content" className="learn-page" tabIndex={-1}>
      <section className="learn-hero">
        <div className="learn-hero__copy">
          <p className="eyebrow">学习笔记 · 以教促学</p>
          <h1 ref={headingRef} tabIndex={-1}>工程学习笔记</h1>
          <p className="learn-hero__lead">
            从上位机、PLC、运动控制和机器视觉四个方向，查阅 {total} 篇原理与调试笔记。
          </p>
          <div className="learn-hero__actions">
            <button type="button" className="primary-action" onClick={() => document.getElementById('note-list')?.scrollIntoView({ behavior: 'auto' })}><span>浏览全部笔记</span><span aria-hidden="true">↓</span></button>
            <IntentLink className="secondary-action" to="/electrical"><span>电气设计</span><span aria-hidden="true">↗</span></IntentLink>
          </div>
        </div>
        <div className="learn-hero__index" aria-hidden="true">
          <span>04</span>
          <i />
          <small>模块</small>
        </div>
      </section>

      <section className="learn-modules" aria-labelledby="learn-modules-title" data-motion-reveal>
        <header className="learn-section__header">
          <div>
            <p className="eyebrow">01 · 模块索引</p>
            <h2 id="learn-modules-title">按能力模块进入</h2>
          </div>
          <p>选择主题，按模块查阅原理和调试记录。</p>
        </header>
        <div className="learn-modules__grid">
          {noteModules.map((module) => (
            <IntentLink
              key={module.id}
              to={module.route}
              className="learn-module-card"
              style={{ '--note-accent': module.accent } as React.CSSProperties}
            >
              <span>{String(noteModules.indexOf(module) + 1).padStart(2, '0')}</span>
              <h3>{module.shortName}</h3>
              <p>{module.description}</p>
              <strong>{getPublishedNoteCount(module.id)} 篇 <i aria-hidden="true">↗</i></strong>
            </IntentLink>
          ))}
        </div>
      </section>

      <section id="note-list" className="note-list-section" aria-labelledby="note-list-title" data-motion-reveal>
        <header className="learn-section__header">
          <div>
            <p className="eyebrow">02 · 文章列表</p>
            <h2 id="note-list-title">{moduleId ? getNoteModule(moduleId).name : '全部学习笔记'}</h2>
          </div>
          <p>{notes.length} 条结果</p>
        </header>

        <div className="note-filters">
          <div className="note-filters__tabs" role="group" aria-label="按模块筛选">
            <button type="button" aria-pressed={!moduleId} className={!moduleId ? 'is-active' : ''} onClick={() => updateParams('module', '')}>
              全部 <span>{total}</span>
            </button>
            {noteModules.map((module) => (
              <button
                key={module.id}
                type="button"
                aria-pressed={moduleId === module.id}
                className={moduleId === module.id ? 'is-active' : ''}
                onClick={() => updateParams('module', module.id)}
              >
                {module.shortName} <span>{getPublishedNoteCount(module.id)}</span>
              </button>
            ))}
          </div>
          <label className="note-search">
            <span>搜索笔记</span>
            <input
              type="search"
              value={query}
              onChange={(event) => updateParams('q', event.target.value)}
              placeholder="输入标题、摘要或标签"
            />
          </label>
        </div>

        {tags.length > 0 && <div className="note-topics" role="group" aria-label="常用标签">
          {tags.map(tag => <button key={tag} type="button" aria-pressed={query === tag}
            onClick={() => updateParams('q', tag === query ? '' : tag)}>{tag}</button>)}
          {query && <button type="button" onClick={() => updateParams('q', '')}>清除关键词 ×</button>}
        </div>}

        {invalidModule ? <p className="learn-notice" role="status">筛选参数中的模块不存在，当前显示全部模块。</p> : null}
        {notes.length > 0 ? (
          <div className="note-grid">
            {notes.map((note) => <NoteCard key={`${note.moduleId}/${note.slug}`} note={note} />)}
          </div>
        ) : (
          <div className="learn-empty" role="status">
            <h3>{query ? '没有匹配的学习笔记' : '该模块暂无已发布文章'}</h3>
            <p>{query ? '请尝试其他关键词，或清空搜索后浏览全部内容。' : '文章发布后会在这里自动出现。'}</p>
            {query ? <button type="button" className="secondary-action" onClick={() => updateParams('q', '')}>清空搜索</button> : null}
          </div>
        )}
      </section>
    </main>
  )
}
