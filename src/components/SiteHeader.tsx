import { useEffect, useId, useRef, useState } from 'react'
import { capabilities } from '../data/capabilities'
import {
  CASES_NAV_ACCENT,
  ELECTRICAL_NAV_ACCENT,
  LEARN_NAV_ACCENT,
  QUICK_TOUR_LABEL,
  QUICK_TOUR_TITLE,
} from '../data/site-config'
import { CapabilityLink } from './CapabilityLink'
import { DeviceDemoMenu } from './DeviceDemoMenu'
import { ExecutiveQuickTour } from './ExecutiveQuickTour'
import { IntentLink, IntentNavLink } from './IntentLink'

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [tourOpen, setTourOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const menuId = useId()
  const toggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const closeMenu = () => setMenuOpen(false)
    const desktop = window.matchMedia('(min-width: 768px)')
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('hashchange', closeMenu)
    if (typeof desktop.addEventListener === 'function') {
      desktop.addEventListener('change', closeMenu)
    } else {
      desktop.addListener(closeMenu)
    }
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('hashchange', closeMenu)
      if (typeof desktop.removeEventListener === 'function') {
        desktop.removeEventListener('change', closeMenu)
      } else {
        desktop.removeListener(closeMenu)
      }
    }
  }, [])

  return (
    <>
      <header
        className={`site-header${scrolled ? ' is-scrolled' : ''}${menuOpen ? ' is-menu-open' : ''}`}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && menuOpen) {
            event.preventDefault()
            setMenuOpen(false)
            toggleRef.current?.focus()
          }
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false)
        }}
      >
        <IntentLink to="/capabilities" className="brand-lockup" title="返回能力图谱">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>
            <b>能力图谱</b>
          </span>
        </IntentLink>

        <button
          ref={toggleRef}
          type="button"
          className="nav-toggle"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          aria-label={menuOpen ? '关闭能力导航' : '展开能力导航'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true">{menuOpen ? '×' : '☰'}</span>
          <span>{menuOpen ? '关闭' : '导航'}</span>
        </button>

        <nav id={menuId} className="primary-nav" aria-label="能力详情">
          <IntentNavLink
            to="/learn"
            className={({ isActive }) => `nav-domain nav-domain--learn${isActive ? ' is-active' : ''}`}
            style={{
              '--nav-accent': LEARN_NAV_ACCENT,
            } as React.CSSProperties}
            onClick={() => setMenuOpen(false)}
          >
            <b>学习笔记</b>
          </IntentNavLink>
          <IntentNavLink
            to="/electrical"
            className={({ isActive }) => `nav-domain nav-domain--electrical${isActive ? ' is-active' : ''}`}
            style={{
              '--nav-accent': ELECTRICAL_NAV_ACCENT,
            } as React.CSSProperties}
            onClick={() => setMenuOpen(false)}
          >
            <b>电气选型</b>
          </IntentNavLink>
          {capabilities.map((capability) => (
            <CapabilityLink
              key={capability.id}
              capability={capability}
              className="nav-domain"
              highlightActive
              style={{ '--nav-accent': capability.accent } as React.CSSProperties}
              onClick={() => setMenuOpen(false)}
            >
              <b>{capability.shortName}</b>
            </CapabilityLink>
          ))}
          <IntentNavLink
            to="/cases"
            className={({ isActive }) => `nav-domain nav-domain--cases${isActive ? ' is-active' : ''}`}
            style={{
              '--nav-accent': CASES_NAV_ACCENT,
            } as React.CSSProperties}
            onClick={() => setMenuOpen(false)}
          >
            <b>问题排查</b>
          </IntentNavLink>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="tour-trigger-pill"
            onClick={() => setTourOpen(true)}
            title={QUICK_TOUR_TITLE}
            aria-haspopup="dialog"
            aria-expanded={tourOpen}
          >
            <span>★</span>{' '}{QUICK_TOUR_LABEL}
          </button>
          <DeviceDemoMenu onOpen={() => setMenuOpen(false)} />
        </div>
      </header>

      <ExecutiveQuickTour isOpen={tourOpen} onClose={() => setTourOpen(false)} />
    </>
  )
}
