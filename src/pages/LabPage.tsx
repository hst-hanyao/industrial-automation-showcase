import { useRef } from 'react'
import { ArrowLeft, ArrowRight, FlaskConical } from 'lucide-react'
import { GesturePhoto } from '../components/GesturePhoto'
import { HandSkeleton } from '../components/HandSkeleton'
import { IntentLink } from '../components/IntentLink'
import { getMediaUrl } from '../lib/media'
import { experiments } from '../data/experiments'
import { examples } from '../data/gesture'
import { usePageMeta } from '../hooks/usePageMeta'
import '../styles/lab.css'

function GestureCover() {
  const hand = examples.find(example => example.photo === 'gesture-three.webp')!
  return <span className="lab-hand" aria-hidden="true">
    <GesturePhoto file={hand.photo} alt="" />
    <HandSkeleton points={hand.points} label="三指手势骨架" />
  </span>
}

function ProjectCover() {
  return <span className="lab-stack" aria-hidden="true">
    {['delivery', 'commission', 'overview'].map(name =>
      <img key={name} width="640" height="360" alt="" decoding="async"
        src={getMediaUrl('projects/' + name + '-cover.webp')} />)}
  </span>
}

const covers = { '/lab/gesture': GestureCover, '/lab/projects': ProjectCover }

export default function LabPage() {
  const heading = useRef<HTMLHeadingElement>(null)
  usePageMeta('探索实验室', heading)
  return <main className="lab-page" id="main-content" tabIndex={-1}>
    <IntentLink className="lab-back" to="/"><ArrowLeft size={16} />返回首页</IntentLink>
    <h1 ref={heading} tabIndex={-1}>探索实验室</h1>
    <div className="lab-grid">
      {experiments.map((item, index) => {
        const Cover = covers[item.to]
        return <IntentLink key={item.to} className="lab-card" to={item.to}
          onPointerMove={event => {
            if (event.pointerType !== 'mouse') return
            const card = event.currentTarget
            const rect = card.getBoundingClientRect()
            card.style.setProperty('--tilt', ((event.clientX - rect.left) / rect.width - .5) * 14 + 'deg')
          }}
          onPointerLeave={event => event.currentTarget.style.removeProperty('--tilt')}>
          <div className="lab-copy">
            <span className="lab-number"><FlaskConical size={19} />实验 {String(index + 1).padStart(2, '0')}</span>
            <h2>{item.title}</h2>
            <p>{item.description}</p>
            <span className="lab-open">{item.action} <ArrowRight size={20} /></span>
          </div>
          <Cover />
        </IntentLink>
      })}
    </div>
  </main>
}
