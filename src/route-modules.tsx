import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { trackLoading } from './lib/loading'
import type { CapabilityId } from './data/capabilities'

type PageModule = { default: ComponentType }
type PageLoader = () => Promise<PageModule>
type PageKey = 'home' | 'lab' | 'projects' | 'gesture' | 'plcCase' | 'cases' | 'learn' | 'learnModule' | 'learnArticle' | 'electrical' | CapabilityId

export const routeLoaders = {
  home: () => import('./pages/HomePage'),
  hmi: () => import('./pages/HmiPage'),
  plc: () => import('./pages/PlcPage'),
  plcCase: () => import('./pages/PlcCasePage'),
  motion: () => import('./pages/MotionPage'),
  lab: () => import('./pages/LabPage'),
  projects: () => import('./pages/ProjectsPage'),
  gesture: () => import('./pages/GesturePage'),
  vision: () => import('./pages/VisionPage'),
  cases: () => import('./pages/CasesPage'),
  learn: () => import('./pages/LearnOverviewPage'),
  learnModule: () => import('./pages/LearnModulePage'),
  learnArticle: () => import('./pages/LearnArticlePage'),
  electrical: () => import('./pages/ElectricalPage'),
} satisfies Record<PageKey, PageLoader>

function lazyPage(load: PageLoader) {
  return lazy(() => trackLoading(load()))
}

export const lazyPages: Record<
  PageKey,
  LazyExoticComponent<ComponentType>
> = {
  home: lazyPage(routeLoaders.home),
  hmi: lazyPage(routeLoaders.hmi),
  plc: lazyPage(routeLoaders.plc),
  plcCase: lazyPage(routeLoaders.plcCase),
  motion: lazyPage(routeLoaders.motion),
  lab: lazyPage(routeLoaders.lab),
  projects: lazyPage(routeLoaders.projects),
  gesture: lazyPage(routeLoaders.gesture),
  vision: lazyPage(routeLoaders.vision),
  cases: lazyPage(routeLoaders.cases),
  learn: lazyPage(routeLoaders.learn),
  learnModule: lazyPage(routeLoaders.learnModule),
  learnArticle: lazyPage(routeLoaders.learnArticle),
  electrical: lazyPage(routeLoaders.electrical),
}

export function preloadRoute(destination: string): Promise<PageModule> | undefined {
  const path = destination.split(/[?#]/, 1)[0] ?? '/'
  if (path === '/' || path === '/capabilities') return routeLoaders.home()
  if (path === '/hmi') return routeLoaders.hmi()
  if (path === '/plc') return routeLoaders.plc()
  if (path === '/plc/case') return routeLoaders.plcCase()
  if (path === '/motion') return routeLoaders.motion()
  if (path === '/lab') return routeLoaders.lab()
  if (path === '/lab/projects') return routeLoaders.projects()
  if (path === '/lab/gesture' || path === '/vision/gesture') return routeLoaders.gesture()
  if (path === '/vision') return routeLoaders.vision()
  if (path === '/cases') return routeLoaders.cases()
  if (path === '/learn') return routeLoaders.learn()
  if (path.startsWith('/learn/')) {
    const segments = path.split('/').filter(Boolean)
    return segments.length === 3 ? routeLoaders.learnArticle() : routeLoaders.learnModule()
  }
  if (path === '/electrical') return routeLoaders.electrical()
  return undefined
}
