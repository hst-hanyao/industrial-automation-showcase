import { IntentLink } from '../IntentLink'
import { getNoteModule, type NoteMeta } from '../../lib/notes/types'

interface NoteCardProps {
  readonly note: NoteMeta
}

export function NoteCard({ note }: NoteCardProps) {
  const module = getNoteModule(note.moduleId)
  return (
    <article className="note-card" style={{ '--note-accent': module.accent } as React.CSSProperties}>
      <div className="note-card__meta">
        <span>{module.shortName}</span>
        <time dateTime={note.date}>{note.date}</time>
      </div>
      <h3>
        <IntentLink to={`/learn/${note.moduleId}/${note.slug}`}>{note.title}</IntentLink>
      </h3>
      <p>{note.summary}</p>
      <div className="tag-row" aria-label="文章标签">
        {note.tags.map((tag) => <span key={tag} translate="no">{tag}</span>)}
      </div>
      {note.relatedSkill ? <small>关联能力：{note.relatedSkill}</small> : null}
    </article>
  )
}
