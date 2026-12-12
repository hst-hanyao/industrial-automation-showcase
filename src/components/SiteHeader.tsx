import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Box, Menu, Search, X } from 'lucide-react'
import { demos, primaryPages } from '../data/navigation'
import { siteAsset } from '../lib/media'
import { DeviceDemoMenu } from './DeviceDemoMenu'
import { IntentLink, IntentNavLink } from './IntentLink'
import '../styles/navigation.css'

const CommandPalette = lazy(() => import('./CommandPalette'))

function alignIndicator(nav: HTMLElement, link: HTMLElement | null) {
  nav.style.setProperty('--nav-width', (link?.offsetWidth ?? 0) + 'px')
  nav.style.setProperty('--nav-left', (link?.offsetLeft ?? 0) + 'px')
}

function restoreIndicator(nav: HTMLElement) {
  alignIndicator(nav, nav.querySelector('[aria-current="page"]'))
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const menuId = useId()
  const header = useRef<HTMLElement>(null)
  const nav = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()

  useEffect(() => {
    const bar = header.current
    const links = nav.current
    if (!bar || !links) return
    let frame = 0
    const measure = () => {
      frame = 0
      const range = document.documentElement.scrollHeight - window.innerHeight
      const progress = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0
      bar.toggleAttribute('data-island', window.scrollY > 24)
      bar.style.setProperty('--read', String(progress))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    const resize = () => {
      restoreIndicator(links)
      schedule()
    }
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : undefined
    observer?.observe(links)
    observer?.observe(document.body)
    const closeMenu = () => setMenuOpen(false)
    const outside = (e: PointerEvent) => {
      if (e.target instanceof Node && !bar.contains(e.target)) closeMenu()
    }
    const shortcut = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.altKey || e.shiftKey) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (document.querySelector('dialog[open]')) return
        e.preventDefault()
        closeMenu()
        setSearchOpen(true)
      }
    }
    const desktop = window.matchMedia?.('(min-width: 900px)')
    desktop?.addEventListener?.('change', closeMenu)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', resize)
    window.addEventListener('hashchange', closeMenu)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', shortcut)
    resize()
    return () => {
      observer?.disconnect()
      cancelAnimationFrame(frame)
      desktop?.removeEventListener?.('change', closeMenu)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', resize)
      window.removeEventListener('hashchange', closeMenu)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', shortcut)
    }
  }, [])

  useEffect(() => {
    if (nav.current) restoreIndicator(nav.current)
  }, [pathname])

  return (
    <>
      <header ref={header} className={'site-header' + (menuOpen ? ' is-menu-open' : '')}
        onKeyDown={e => {
          if (e.key === 'Escape' && menuOpen) {
            setMenuOpen(false)
            toggle.current?.focus()
          }
        }}
        onBlur={e => {
          if (!e.currentTarget.contains(e.relatedTarget)) setMenuOpen(false)
        }}
      >
        <IntentLink to="/" className="brand-lockup" aria-label="能力图谱，返回首页" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <b>能力图谱</b>
        </IntentLink>
        <button ref={toggle} type="button" className="nav-toggle" aria-expanded={menuOpen} aria-controls={menuId}
          aria-label={menuOpen ? '关闭能力导航' : '展开能力导航'} onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X /> : <Menu />}
        </button>
        <nav ref={nav} id={menuId} className="primary-nav" aria-label="能力详情"
          onMouseLeave={e => restoreIndicator(e.currentTarget)}
          onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) restoreIndicator(e.currentTarget) }}>
          <span className="nav-indicator" aria-hidden="true" />
          {['工程能力', '设计、笔记与实验'].map((name, index) => (
            <div role="group" aria-label={name} key={name} className="nav-group">
              <span className="nav-caption" aria-hidden="true">{name}</span>
              {(index === 0 ? primaryPages.slice(0, 4) : primaryPages.slice(4)).map(page => (
                <IntentNavLink key={page.to} to={page.to} className="nav-domain"
                  onClick={() => setMenuOpen(false)}
                  onMouseEnter={e => nav.current && alignIndicator(nav.current, e.currentTarget)}
                  onFocus={e => nav.current && alignIndicator(nav.current, e.currentTarget)}>
                  {page.title}
                </IntentNavLink>
              ))}
            </div>
          ))}
          <div role="group" aria-label="三维演示" className="nav-group nav-demos">
            <span className="nav-caption" aria-hidden="true">3D 演示</span>
            {demos.map(demo => <a key={demo.to} href={siteAsset(demo.to)}><Box size={16} />{demo.title}</a>)}
          </div>
        </nav>
        <div className="header-actions">
          <button className="search-toggle" type="button" aria-haspopup="dialog" aria-expanded={searchOpen}
            aria-label="搜索笔记与案例" aria-keyshortcuts="Control+k Meta+k" title="搜索笔记与案例 (Ctrl / ⌘ K)"
            onClick={() => { setMenuOpen(false); setSearchOpen(true) }}>
            <Search size={19} /><kbd>Ctrl K</kbd>
          </button>
          <DeviceDemoMenu onOpen={() => setMenuOpen(false)} />
        </div>
        <span className="header-progress" aria-hidden="true" />
      </header>
      {searchOpen && <Suspense fallback={<span role="status" className="search-loading">正在加载搜索…</span>}>
        <CommandPalette onClose={() => setSearchOpen(false)} />
      </Suspense>}
    </>
  )
}
