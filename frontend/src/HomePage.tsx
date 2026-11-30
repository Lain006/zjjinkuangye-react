import type { FormEvent } from 'react'
import { ArrowRight, ArrowUpRight, CalendarDays, ChartNoAxesColumnIncreasing, FileText, Search } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { topicOptions } from '../../backend/src/topics'
import { type Analytics, type DocumentList, displayDate, useApi, withQuery } from './api'
import { LoadingBlock, StateBlock } from './components'
import CoreColumn from './CoreColumn'
import FeaturedTopics from './FeaturedTopics'
import './home.css'

function HomeSearch() {
  const navigate = useNavigate()
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = String(new FormData(event.currentTarget).get('q') ?? '').trim()
    navigate(withQuery('/documents', new URLSearchParams(query ? { q: query } : undefined)))
  }
  return (
    <form className="search-field hero-search" role="search" onSubmit={search}>
      <Search size={18} aria-hidden />
      <input aria-label="搜索合规文献" name="q" type="search" maxLength={120} placeholder="搜索关键词，例如「跨境资金」「矿业政策」" />
      <button type="submit" className="button button--primary">检索 <ArrowRight size={16} aria-hidden /></button>
    </form>
  )
}

export function HomePage() {
  const stats = useApi<Analytics>('/analytics')
  const latest = useApi<DocumentList>(withQuery('/documents', new URLSearchParams({ pageSize: '20' })))
  const documents = latest.status === 'ready' ? latest.data.items : []
  // Always show the seven primary topics; a topic without published records is a barren
  // stratum rather than a missing band, which keeps the instrument honest and complete.
  const counts = new Map((stats.status === 'ready' ? stats.data.topics : []).map(item => [item.label, item.count]))
  const coreItems = topicOptions.map(label => ({ label, count: counts.get(label) ?? 0 }))
  const sampled = coreItems.filter(item => item.count > 0).length

  return (
    <div className="home">
      <section className="hero" aria-labelledby="home-title">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="kicker">课程项目 · 跨境矿业合规证据研究</p>
            <h1 id="home-title" className="display-title hero-title">
              <span>矿脉、国境</span>
              <span>与<em>证据</em></span>
            </h1>
            <p className="lede hero-lede">
              从海南自贸港到海外矿业项目，把公开政策、企业披露与行业文献整理成可检索、
              可回查出处的合规证据。
            </p>
            <HomeSearch />
            <ul className="hero-entries" aria-label="快捷入口">
              <li><Link to="/documents">浏览全部文献 <ArrowUpRight size={14} aria-hidden /></Link></li>
              <li><Link to="/analytics">查看数据分析 <ArrowUpRight size={14} aria-hidden /></Link></li>
            </ul>
            <dl className="hero-stats">
              <div>
                <dt><FileText size={14} aria-hidden />已发布文献</dt>
                <dd className="readout">{stats.status === 'ready' ? stats.data.total.toLocaleString('zh-CN') : '—'}</dd>
              </div>
              <div>
                <dt><ChartNoAxesColumnIncreasing size={14} aria-hidden />覆盖地区</dt>
                <dd className="readout">{stats.status === 'ready' ? stats.data.regions.length.toLocaleString('zh-CN') : '—'}</dd>
              </div>
              <div>
                <dt><CalendarDays size={14} aria-hidden />最近采集</dt>
                <dd className="readout">{stats.status === 'ready' ? displayDate(stats.data.latestCollectedAt) : '—'}</dd>
              </div>
            </dl>
          </div>
          <section className="hero-rig" aria-labelledby="core-title">
            <header className="hero-rig-head">
              <div>
                <p className="kicker">取芯 · 按主题</p>
                <h2 id="core-title" className="section-title">主题岩芯</h2>
              </div>
              <p className="hero-rig-note">七层主题按真实收录量分层，{sampled} 层已有取样。拖动钻头，或直接在编录中切换。</p>
            </header>
            {stats.status === 'ready' && stats.data.total > 0
              ? <CoreColumn items={coreItems} total={stats.data.total} />
              : <div className="hero-rig-state" role="status">
                {stats.status === 'loading' ? '正在读取主题收录量…'
                  : stats.status === 'error' ? <>暂时无法读取主题收录量。<button className="inline-button" type="button" onClick={stats.retry}>重试</button></>
                    : '文献库暂无已发布记录。'}
              </div>}
          </section>
        </div>
      </section>

      <section className="archive-stage sheet-surface" aria-labelledby="recent-title">
        <div className="container archive-inner">
          <header className="archive-head">
            <div>
              <p className="kicker">档案台 · 最近收录</p>
              <h2 id="recent-title" className="section-title">新入库的证据</h2>
            </div>
            <Link className="text-link" to="/documents">进入文献库 <ArrowRight size={15} aria-hidden /></Link>
          </header>

          {latest.status === 'loading' && <LoadingBlock />}
          {latest.status === 'error' && <StateBlock title="暂时无法加载文献" detail={latest.message} retry={latest.retry} />}
          {latest.status === 'ready' && (documents.length ? (
            <ul className="tray-grid">
              {documents.slice(0, 3).map((doc) => (
                <li key={doc.id}>
                  <Link className="tray-card" to={'/documents/' + encodeURIComponent(doc.id)}>
                    <p className="tray-meta">
                      {doc.publishDate ? <time dateTime={doc.publishDate}>{displayDate(doc.publishDate)}</time> : <span>日期待补</span>}
                      <span>{doc.sourceType || '来源类型待补'}</span>
                    </p>
                    <h3 className="tray-title">{doc.title}</h3>
                    {doc.summary && <p className="tray-summary">{doc.summary}</p>}
                    <p className="tray-foot">
                      <span>{doc.sourceName || '来源待补充'}</span>
                      <span>{doc.region || '地区待补'}</span>
                    </p>
                    <span className="tray-cut" aria-hidden="true">
                      <span className="tray-cut-line" />
                      <span className="tray-cut-label">出处剖面</span>
                      <span className="tray-cut-source">{doc.sourceName || '来源机构未记录'}</span>
                      <span className="tray-cut-excerpt">{doc.excerpt || doc.summary || '正文摘录待补充'}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <StateBlock title="还没有已发布文献" detail="文献发布后将在这里显示。" />)}

          <div className="archive-split">
            <FeaturedTopics latest={latest.status === 'ready' ? latest.data : undefined} />
            <aside className="archive-note">
              <h2 className="section-title">研究口径</h2>
              <p>文献只从公开渠道采集，发布前由组内核验来源与摘录位置；收录、审核、发布与归档都留有审计记录。</p>
              <dl className="archive-facts">
                <div><dt>数据来源</dt><dd>Neon PostgreSQL</dd></div>
                <div><dt>公开接口</dt><dd className="readout">/api/v1/documents</dd></div>
                <div><dt>服务</dt><dd>Express 5 · Render</dd></div>
              </dl>
            </aside>
          </div>
        </div>
      </section>
    </div>
  )
}