import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { IntentLink } from '../components/IntentLink'
import { usePageMeta } from '../hooks/usePageMeta'
import { getNoteNeighbors, getPublishedNote, loadNoteBody } from '../lib/notes/catalog'
import { getNotesImageUrl } from '../lib/notes/media'
import { getNoteModule, isNoteModuleId, practiceLinks } from '../lib/notes/types'
import '../styles/learn.css'

interface ArticleBodyState {
  readonly key: string
  readonly body: string
  readonly error?: string
}

function ArticleIndex() {
  const nav = useRef<HTMLElement>(null)
  const [headings, setHeadings] = useState<HTMLElement[]>([])
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const nodes = nav.current?.closest('article')?.querySelectorAll<HTMLElement>('.learn-article__body h2')
      if (nodes) setHeadings(Array.from(nodes))
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  return <nav ref={nav} className="note-topics" aria-label="本文目录" hidden={!headings.length}>
    {headings.map((item, i) => <button key={i} type="button" onClick={() => {
      item.tabIndex = -1
      item.focus({ preventScroll: true })
      item.scrollIntoView({ block: 'start' })
    }}>{item.textContent}</button>)}
  </nav>
}

function NoteMarkdownImage({ src, alt }: { readonly src?: string; readonly alt?: string }) {
  if (!src) return null
  return <img src={getNotesImageUrl(src)} alt={alt ?? ''} loading="lazy" />
}

export default function LearnArticlePage() {
  const { moduleId: rawModuleId, slug } = useParams()
  const rootRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [bodyState, setBodyState] = useState<ArticleBodyState>({ key: '', body: '' })
  const validModule = rawModuleId !== undefined && isNoteModuleId(rawModuleId)
  const note = validModule && slug ? getPublishedNote(rawModuleId, slug) : undefined
  const module = note ? getNoteModule(note.moduleId) : undefined
  const neighbors = note ? getNoteNeighbors(note) : {}

  usePageMeta(note?.title ?? '学习笔记不存在', headingRef)

  useEffect(() => {
    if (!note) return
    let active = true
    void loadNoteBody(note)
      .then((body) => {
        if (active) setBodyState({ key: note.filePath, body })
      })
      .catch((error: unknown) => {
        if (active) setBodyState({
          key: note.filePath,
          body: '',
          error: error instanceof Error ? error.message : '文章正文加载失败',
        })
      })
    return () => {
      active = false
    }
  }, [note])

  if (!note || !module) {
    return (
      <main id="main-content" className="learn-page learn-page--empty" tabIndex={-1}>
        <section className="learn-empty" role="status">
          <p className="eyebrow">未找到文章</p>
          <h1 ref={headingRef} tabIndex={-1}>学习笔记不存在或尚未发布</h1>
          <p>请检查链接，或返回模块列表浏览已发布内容。</p>
          <IntentLink className="secondary-action" to={validModule && rawModuleId ? `/learn/${rawModuleId}` : '/learn'}>
            返回模块列表
          </IntentLink>
        </section>
      </main>
    )
  }

  const loading = bodyState.key !== note.filePath
  const previous = neighbors.previous
  const next = neighbors.next

  return (
    <main
      ref={rootRef}
      id="main-content"
      className="learn-page learn-article"
      tabIndex={-1}
      style={{ '--note-accent': module.accent } as React.CSSProperties}
    >
      <article>
        <header className="learn-article__header">
          <nav className="learn-breadcrumb" aria-label="面包屑">
            <IntentLink to="/learn">学习记录</IntentLink>
            <span aria-hidden="true">/</span>
            <IntentLink to={module.route}>{module.shortName}</IntentLink>
            <span aria-hidden="true">/</span>
            <span>正文</span>
          </nav>
          <p className="eyebrow">{module.shortName} · 学习笔记</p>
          <h1 ref={headingRef} tabIndex={-1}>{note.title}</h1>
          <p className="learn-article__summary">{note.summary}</p>
          <div className="learn-article__meta">
            <IntentLink to={practiceLinks[module.id].to}>{practiceLinks[module.id].title} ↗</IntentLink>
            <time dateTime={note.date}>{note.date}</time>
            {note.relatedSkill ? <span>关联能力：{note.relatedSkill}</span> : null}
          </div>
          <div className="tag-row" aria-label="文章标签">
            {note.tags.map((tag) => <span key={tag} translate="no">{tag}</span>)}
          </div>
        </header>

        {!loading && !bodyState.error && <ArticleIndex key={note.filePath} />}
        <div className="learn-article__body">
          {loading ? <p role="status" data-buffering>正在加载文章正文…</p> : null}
          {!loading && bodyState.error ? <p className="learn-notice" role="alert">{bodyState.error}</p> : null}
          {!loading && !bodyState.error ? (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{ img: NoteMarkdownImage }}
            >
              {bodyState.body}
            </ReactMarkdown>
          ) : null}
        </div>
      </article>

      <nav className="learn-article__pagination" aria-label="相邻文章">
        {previous ? (
          <IntentLink to={`/learn/${previous.moduleId}/${previous.slug}`} className="learn-article__neighbor">
            <span>上一篇 · 较新</span>
            <strong>{previous.title}</strong>
          </IntentLink>
        ) : <span />}
        <IntentLink to={module.route} className="learn-article__back">返回{module.shortName}列表</IntentLink>
        {next ? (
          <IntentLink to={`/learn/${next.moduleId}/${next.slug}`} className="learn-article__neighbor learn-article__neighbor--next">
            <span>下一篇 · 较旧</span>
            <strong>{next.title}</strong>
          </IntentLink>
        ) : <span />}
      </nav>
    </main>
  )
}
