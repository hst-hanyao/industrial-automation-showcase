import { useRef, useState, type KeyboardEvent } from 'react'
import { ArrowLeft, Expand, Images } from 'lucide-react'
import { ImageViewer } from '../components/ImageViewer'
import { IntentLink } from '../components/IntentLink'
import { SafeImage } from '../components/SafeImage'
import { usePageMeta } from '../hooks/usePageMeta'
import { useMotionMode } from '../features/motion/useMotionMode'
import { getMediaUrl } from '../lib/media'
import '../styles/projects.css'

const screens = [
  ['ledger', '项目台账', '六个设备项目的研发状态与计划周期', '#4277ff'],
  ['overview', '项目总览', '晶圆电镀设备的进度趋势与各端验证情况', '#06a998'],
  ['requirements', '需求整理', '工艺配方与批次追溯的五项需求及确认版本', '#793cf0'],
  ['selection', '电气选型', '按参数筛选控制器型号，加入采购 BOM', '#1d8af4'],
  ['delivery', '交期看板', '按承诺日期区分逾期、临期与正常物料', '#ee7349'],
  ['program', '程序设计', '逐项跟踪 PLC 功能的实现和验证进度', '#3557eb'],
  ['commission', '现场调试', '按调试阶段核对已通过和待复测的检查项', '#00a487'],
  ['issues', '问题整理', '跟踪阀门反馈超时等问题的处理与验证状态', '#a647dc'],
] as const

type Screen = typeof screens[number]

function Screenshot({ screen, hero = false }: { screen: Screen; hero?: boolean }) {
  const [name, caption, alt] = screen
  const file = 'projects/' + name + '.webp'
  return <ImageViewer media={{ file, caption, alt, width: 2560, height: 1440 }}>
    <SafeImage src={getMediaUrl(file)} alt={alt} width={2560} height={1440}
      srcSet={getMediaUrl('projects/' + name + '-sm.webp') + ' 1280w, ' + getMediaUrl(file) + ' 2560w'}
      sizes="(min-width: 2000px) 1800px, 94vw" decoding="async" loading={hero ? 'eager' : 'lazy'} />
    <span><Expand size={16} />放大查看</span>
  </ImageViewer>
}

function BackToLab() {
  return <IntentLink className="projects-back" to="/lab"><ArrowLeft size={17} />返回探索实验室</IntentLink>
}

export default function ProjectsPage() {
  const heading = useRef<HTMLHeadingElement>(null)
  usePageMeta('工业自动化项目管理系统', heading)
  const [index, select] = useState(0)
  const current = screens[index] ?? screens[0]
  const motion = useMotionMode()

  function navigate(event: KeyboardEvent<HTMLElement>) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? screens.length - 1
      : (index + (event.key === 'ArrowLeft' ? -1 : 1) + screens.length) % screens.length
    select(next)
    event.currentTarget.querySelectorAll('button')[next]?.focus()
  }

  return <main className="projects-page" id="main-content" tabIndex={-1} data-motion={motion}>
    <header className="projects-head">
      <BackToLab />
      <span><Images size={16} />真实界面 · 虚拟数据</span>
    </header>
    <h1 ref={heading} tabIndex={-1}>工业自动化<span>项目管理系统</span></h1>
    <p className="projects-lead">从需求确认到现场复测，跟踪一台晶圆电镀设备的研发进度。</p>
    <div className="projects-hero">
      <Screenshot screen={screens[1]} hero />
    </div>
    <section className="projects-gallery" aria-labelledby="screens-heading">
      <div className="projects-light" style={{ backgroundColor: current[3] }} />
      <header>
        <h2 id="screens-heading">系统界面</h2>
        <span>0{index + 1} / 08</span>
      </header>
      <nav aria-label="选择项目管理界面" onKeyDown={navigate}>
        {screens.map(([name, label], i) =>
          <button key={name} aria-pressed={i === index} type="button" onClick={() => select(i)}>{label}</button>)}
      </nav>
      <p aria-live="polite">{current[2]}</p>
      <Screenshot key={current[0]} screen={current} />
    </section>
    <footer className="projects-end">
      <h2>技术架构</h2>
      <ul>{['Vue 3', 'TypeScript', 'Python', 'FastAPI', 'PostgreSQL', 'Docker'].map(name => <li key={name}>{name}</li>)}</ul>
      <BackToLab />
    </footer>
  </main>
}
