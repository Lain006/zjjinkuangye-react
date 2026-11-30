import { lazy, Suspense, useEffect, useRef } from 'react'
import { ArrowUpRight, ChartNoAxesColumnIncreasing, Database, FolderOpen, House, NotebookPen } from 'lucide-react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { HomePage } from './HomePage'
import { DocumentPage, LibraryPage } from './Documents'
import { LoadingBlock, StateBlock } from './components'
import { StageMotionControl } from './Stage'
import SurveyField from './SurveyField'
import RouteBreak from './RouteBreak'
import { useApi, type Analytics } from './api'
import './styles.css'

const AnalyticsPage = lazy(() => import('./AnalyticsPage'))
const AdminPage = lazy(() => import('./admin/AdminPage'))
const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
const repositoryUrl = 'https://github.com/Lain006/zjjinkuangye-react'

const routeLabels: Record<string, string> = {
  '/': '首页',
  '/documents': '文献库',
  '/analytics': '数据分析',
  '/admin': '采集管理',
}

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <path d="M20 2.5 35 11v18L20 37.5 5 29V11Z" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M5 17.5 20 24l15-6.5M5 22.5 20 29l15-6.5" fill="none" stroke="currentColor" strokeWidth="0.9" opacity=".65" />
      <path d="M20 24 20 37" stroke="currentColor" strokeWidth="0.9" opacity=".4" />
      <path d="M16.6 11.6 20 8.4l3.4 3.2L20 14.8Z" fill="currentColor" opacity=".9" />
      <circle cx="20" cy="11.6" r="6.2" fill="none" stroke="currentColor" strokeWidth="0.7" opacity=".45" />
    </svg>
  )
}

function HeaderTelemetry() {
  const stats = useApi<Analytics>('/analytics')
  const ready = stats.status === 'ready'
  // The slots are always rendered so the navigation never reflows when data lands.
  return (
    <dl className="header-telemetry" aria-label="文献库实时概况" aria-hidden={ready ? undefined : true}>
      <div><dt>馆藏</dt><dd><b>{ready ? stats.data.total.toLocaleString('zh-CN') : '—'}</b> 条</dd></div>
      <div><dt>地区</dt><dd><b>{ready ? stats.data.regions.length.toLocaleString('zh-CN') : '—'}</b></dd></div>
    </dl>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef<string | null>(null)

  useEffect(() => {
    document.title = `${routeLabels[pathname] ?? '文献详情'} · 紫金矿业跨境合规证据工作台`

    const changedRoute = previousPath.current !== null && previousPath.current !== pathname
    const openedDirectDocument = previousPath.current === null && pathname.startsWith('/documents/')
    previousPath.current = pathname
    if (changedRoute || openedDirectDocument) main.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return (
    <div className="app-shell">
      <SurveyField />
      <a className="skip-link" href="#main-content">跳到主要内容</a>
      <div className={/^\/(?:documents|analytics)(?:\/|$)/.test(pathname) ? 'app-workspace app-workspace--catalog' : 'app-workspace'}>
        <header className="site-header">
          <div className="container header-inner">
            <Link to="/" className="brand" aria-label="紫金矿业跨境合规证据工作台 · 返回首页">
              <BrandMark />
              <span className="brand-copy">
                <strong>紫金矿业</strong>
                <span>跨境合规证据工作台</span>
              </span>
            </Link>
            <nav className="topnav" aria-label="主导航">
              <NavLink end to="/"><House size={14} aria-hidden />首页</NavLink>
              <NavLink to="/documents"><FolderOpen size={14} aria-hidden />文献库</NavLink>
              <NavLink to="/analytics"><ChartNoAxesColumnIncreasing size={14} aria-hidden />数据分析</NavLink>
              <NavLink to="/admin"><NotebookPen size={14} aria-hidden />采集管理</NavLink>
            </nav>
            <div className="header-tools">
              <HeaderTelemetry />
              <StageMotionControl />
            </div>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} ref={main}>
          <Suspense fallback={<div className="container route-space"><LoadingBlock label="正在打开页面" /></div>}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/documents" element={<LibraryPage />} />
              <Route path="/documents/:id" element={<DocumentPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={
                <div className="container route-space">
                  <StateBlock title="页面不存在" detail="可以返回首页或从文献库继续查找。">
                    <Link className="button button--primary" to="/documents">打开文献库</Link>
                  </StateBlock>
                </div>
              } />
            </Routes>
          </Suspense>
        </main>
      </div>
      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <strong>紫金矿业跨境合规证据工作台</strong>
            <p>课程项目。依据公开政策、企业披露与行业文献整理，每条记录保留来源机构、发布日期与原始出处，可逐条回查。</p>
            <div className="footer-links">
              <a href={`${apiBase}/api/v1/documents`} target="_blank" rel="noopener noreferrer"><Database size={13} aria-hidden />文献接口<ArrowUpRight size={12} aria-hidden /></a>
              <a href={`${apiBase}/api/v1/analytics`} target="_blank" rel="noopener noreferrer"><ChartNoAxesColumnIncreasing size={13} aria-hidden />分析接口<ArrowUpRight size={12} aria-hidden /></a>
              <a href={repositoryUrl} target="_blank" rel="noopener noreferrer">GitHub 仓库<ArrowUpRight size={12} aria-hidden /></a>
            </div>
          </div>
          <div className="footer-meta">
            <span>动态网站开发技术 · 期末小组项目</span>
            <span>React 19 · Express 5 · PostgreSQL 17</span>
            <span>ASSAY ATLAS / 矿测图谱 · V2</span>
          </div>
        </div>
      </footer>
      <RouteBreak />
    </div>
  )
}