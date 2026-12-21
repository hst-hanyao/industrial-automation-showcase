import { Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { lazyPages } from '../route-modules'
import { useShowcaseInteractions } from '../features/motion/useShowcaseInteractions'
import { NotFound } from './NotFound'
import { RouteErrorBoundary } from './RouteErrorBoundary'
import { RouteTransition } from './RouteTransition'
import { SiteFooter } from './SiteFooter'
import { AmbientLight } from './AmbientLight'
import { SiteHeader } from './SiteHeader'

const {
  home: HomePage,
  hmi: HmiPage,
  plc: PlcPage,
  plcCase: PlcCasePage,
  motion: MotionPage,
  vision: VisionPage,
  lab: LabPage,
  projects: ProjectsPage,
  gesture: GesturePage,
  cases: CasesPage,
  learn: LearnOverviewPage,
  learnModule: LearnModulePage,
  learnArticle: LearnArticlePage,
  electrical: ElectricalPage,
} = lazyPages

function LoadingRoute() {
  return (
    <main className="route-loading" id="main-content" tabIndex={-1}>
      <p role="status">正在加载页面模块…</p>
    </main>
  )
}

export function AppShell() {
  const location = useLocation()
  useShowcaseInteractions()

  return (
    <div className="app-shell" data-home={location.pathname === '/' || location.pathname === '/capabilities'}>
      <AmbientLight />
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault()
          const main = document.getElementById('main-content')
          main?.focus({ preventScroll: true })
          main?.scrollIntoView({ block: 'start' })
        }}
      >跳到主要内容</a>
      <SiteHeader />
      <RouteTransition routeKey={location.pathname} />
      <RouteErrorBoundary key={location.pathname}>
        <Suspense fallback={<LoadingRoute />}>
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/capabilities" element={<HomePage />} />
            <Route path="/hmi" element={<HmiPage />} />
            <Route path="/plc" element={<PlcPage />} />
            <Route path="/plc/case" element={<PlcCasePage />} />
            <Route path="/motion" element={<MotionPage />} />
            <Route path="/lab" element={<LabPage />} />
            <Route path="/lab/projects" element={<ProjectsPage />} />
            <Route path="/lab/gesture" element={<GesturePage />} />
            <Route path="/vision/gesture" element={
              <Navigate replace to={{ pathname: '/lab/gesture', search: location.search, hash: location.hash }} />
            } />
            <Route path="/vision" element={<VisionPage />} />
            <Route path="/cases" element={<CasesPage />} />
            <Route path="/learn" element={<LearnOverviewPage />} />
            <Route path="/learn/:moduleId" element={<LearnModulePage />} />
            <Route path="/learn/:moduleId/:slug" element={<LearnArticlePage />} />
            <Route path="/electrical" element={<ElectricalPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
      <SiteFooter />
    </div>
  )
}
