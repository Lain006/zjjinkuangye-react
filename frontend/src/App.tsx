import { lazy, Suspense, useEffect, useRef } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { DocumentPage, LibraryPage } from './Documents'
import { LoadingBlock, StateBlock } from './components'
import RouteCarry from './RouteCarry'
import { legacyAnalysisTarget } from './legacyAnalysis'
import './paper-ui.css'
import './atlas/tokens.css'

const Journal = lazy(() => import('./expeditionJournal/Journal'))
const MiningMapPage = lazy(() => import('./atlas/mining/MiningMapPage'))
const AnalyticsPage = lazy(() => import('./AnalyticsPage'))
const EvidenceChamber = lazy(() => import('./evidenceChamber/EvidenceChamber'))
function PageEntry({to}:{to:string}) {
  // The registry and lens keep separate HTML entries and their original style scope.
  useEffect(()=>{window.location.replace(to)},[to])
  return <div data-design="atlas"><a className="text-link" href={to}>打开研究空间</a></div>
}

export default function App() {
  const { pathname, search, hash } = useLocation()
  const journalHome = pathname === '/'
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef<string | null>(null)

  useEffect(() => {
    const labels: Record<string, string> = {
      '/': '首页',
      '/documents': '文献库',
      '/map': '风险地图',
      '/analytics': '数据分析',
      '/research': '证据研究室',
      '/registry': '档案编目室',
    }
    const label=labels[pathname.replace(/\/$/,'')] ?? (pathname.startsWith('/documents/') ? '文献详情' : '图鉴索引')
    document.title = journalHome ? '紫金勘探手记 · 紫金矿业跨境合规与地质勘探研究' : `${label} · 紫金矿业跨境合规证据工作台`

    const changedRoute = previousPath.current !== null && previousPath.current !== pathname
    const openedDirectDocument = previousPath.current === null && pathname.startsWith('/documents/')
    previousPath.current = pathname
    if (changedRoute || openedDirectDocument) main.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, journalHome])

  if (journalHome) return <Suspense fallback={<div data-design="atlas"><LoadingBlock label="正在展开紫金勘探手记" /></div>}><Journal /></Suspense>

  const params = new URLSearchParams(search)
  const route = pathname.toLowerCase().replace(/\/$/, '')
  if (route === '/admin' || route === '/registry' || route === '/intake') {
    if (route === '/intake') params.set('panel','receipts')
    return <PageEntry to={'/registry'+(params.size?'?'+params:'')+hash}/>
  }
  if (route === '/report' || route === '/copilot') {
    if (route === '/report') params.set('view','report')
    return <PageEntry to={'/reference/evidence-lens/'+(params.size?'?'+params:'')+hash}/>
  }
  if (route === '/library' || route === '/search' || route === '/about') {
    const oldSearch=params.get('search')
    if (oldSearch && !params.has('q')) params.set('q',oldSearch)
    params.delete('search')
    if (route !== '/library' || params.size) params.set('catalog','1')
    if (route === '/about') params.set('about','1')
    return <Navigate replace to={{pathname:'/documents',search:params.toString(),hash}}/>
  }
  if (route === '/guide') {
    params.set('course','1')
    return <Navigate replace to={{pathname:'/analytics',search:params.toString(),hash}}/>
  }
  if (route === '/dashboard' || route === '/risk-model' || (route === '/analysis' && params.get('view') === 'screen')) {
    params.set('risk','1');params.set('desk','1')
    return <Navigate replace to={{pathname:'/map',search:params.toString(),hash}}/>
  }
  if (/^\/(?:analytics|analysis)\/?$/i.test(pathname)) {
    const target = legacyAnalysisTarget(new URLSearchParams(search))
    if (target) return <Navigate replace to={target} />
    if (route === '/analysis') return <Navigate replace to={{pathname:'/analytics',search,hash}}/>
  }

  if (/^\/(?:keywords|graph)\/?$/i.test(pathname)) {
    const params = new URLSearchParams(search)
    const keyword = params.get('keyword')
    if (keyword && !params.has('term')) params.set('term', keyword)
    params.delete('keyword')
    return <Navigate replace to={{ pathname: '/research', search: params.toString() }} />
  }

  const expeditionRoute = /^\/(?:map|analytics|research)\/?$/i.test(pathname) || /^\/documents(?:\/[^/]+)?\/?$/.test(pathname)

  return <>
    {expeditionRoute ? <div data-design="atlas">
      <a className="skip-link" href="#main-content">跳到主要内容</a>
      <main id="main-content" tabIndex={-1} ref={main}>
        <Suspense fallback={<LoadingBlock label={/^\/research\/?$/i.test(pathname) ? '正在展开证据手稿' : /^\/analytics\/?$/i.test(pathname) ? '正在打开测绘图版' : '正在打开勘探图'} />}>
        <Routes>
          <Route path="/map" element={<MiningMapPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/research" element={<EvidenceChamber />} />
          <Route path="/documents" element={<LibraryPage />} />
          <Route path="/documents/:id" element={<DocumentPage />} />
        </Routes>
        </Suspense>
      </main>
    </div> :
    <main className="atlas-missing-page" data-design="atlas" id="main-content" ref={main} tabIndex={-1}>
      <StateBlock title="图鉴中没有这一页" detail="可以返回勘探手记，或在收藏室按题名检索。">
        <Link className="atlas-action" to="/">返回勘探手记</Link>
        <Link className="atlas-action" to="/documents?catalog=1">查阅馆藏目录</Link>
      </StateBlock>
    </main>}
    <RouteCarry />
  </>
}
