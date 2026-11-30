import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { topicOptions } from '../../backend/src/topics'
import { displayDate, useApi, withQuery, type ComplianceDocument, type DocumentList } from './api'
import { useStageMotion } from './stageMotion'
import { mineralFor } from './CoreColumn'

const intervalMs = 5200
const storageKey = 'home-featured-topic'

function initialTopic(rotation: readonly string[]) {
  try {
    const stored = sessionStorage.getItem(storageKey)
    if (stored !== null) {
      const previous = rotation.indexOf(stored)
      if (previous >= 0) return (previous + 1) % rotation.length
    }
  } catch { /* Storage is optional. */ }
  return Math.floor(Math.random() * rotation.length)
}

function SampleBody({ doc, topic }: { doc?: ComplianceDocument; topic: string }) {
  if (!doc) return <p className="sampling-status">这个专题暂未收录公开文献。</p>
  return (
    <div className="sampling-record" key={doc.id}>
      <p className="sampling-byline">
        <span>{doc.sourceName || '来源待补充'}</span>
        {doc.publishDate && <time dateTime={doc.publishDate}>{displayDate(doc.publishDate)}</time>}
      </p>
      <h3><Link to={'/documents/' + encodeURIComponent(doc.id)}>{doc.title}</Link></h3>
      {doc.summary && <p className="sampling-summary">{doc.summary}</p>}
      <p className="sampling-topic-tag">{topic}</p>
    </div>
  )
}

function SamplePreview({ topic }: { topic: string }) {
  const preview = useApi<DocumentList>(withQuery('/documents', new URLSearchParams({ topic, pageSize: '1' })))
  if (preview.status === 'loading') return <p className="sampling-status">正在读取专题样本文献…</p>
  if (preview.status === 'error') return <p className="sampling-status">暂时无法读取专题文献。<button className="inline-button" type="button" onClick={preview.retry}>重试</button></p>
  return <SampleBody doc={preview.data.items[0]} topic={topic} />
}

export default function FeaturedTopics({ latest }: { latest?: DocumentList }) {
  const panel = useRef<HTMLElement>(null)
  // Only topics that actually hold published records take part in the rotation;
  // an empty topic would make the samples read as a broken fetch.
  const rotation = useMemo(() => {
    const sampled = latest?.facets.topics.filter(item => item.count > 0).map(item => item.label) ?? []
    return sampled.length ? sampled : [...topicOptions]
  }, [latest])
  const [index, setIndex] = useState(() => initialTopic(rotation))
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const motion = useStageMotion()
  const playing = motion === 'running' && !paused
  const safeIndex = Math.min(index, rotation.length - 1)
  const topic = rotation[safeIndex]
  const topicUrl = withQuery('/documents', new URLSearchParams({ topic }))
  const topicDocs = useMemo(() => latest?.items.filter(doc => doc.topic === topic) ?? [], [latest, topic])
  const doc = topicDocs[0]
  const count = latest?.facets.topics.find(item => item.label === topic)?.count
  const mineral = mineralFor(topic, safeIndex)

  useEffect(() => {
    try { sessionStorage.setItem(storageKey, topic) } catch { /* Rotation still works. */ }
  }, [topic])

  useEffect(() => {
    if (!playing || hovered || focused || !panel.current) return
    let inView = false
    let timer: number | undefined
    function schedule() {
      window.clearTimeout(timer)
      if (!inView || document.hidden) return
      timer = window.setTimeout(() => setIndex(current => (current + 1) % rotation.length), intervalMs)
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      schedule()
    })
    observer.observe(panel.current)
    document.addEventListener('visibilitychange', schedule)
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [focused, hovered, index, playing, rotation.length])

  return (
    <section ref={panel} className="sampling" aria-label="专题取样台" aria-roledescription="轮播"
      style={{ '--sample-mineral': mineral } as CSSProperties}
      onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true) }}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
      <header className="sampling-head">
        <div>
          <p className="data-label">专题取样</p>
          <h2>{topic}</h2>
        </div>
        <p className="sampling-figure">
          <strong className="readout">{count === undefined ? '—' : count.toLocaleString('zh-CN')}</strong>
          <span>条公开文献</span>
        </p>
      </header>
      <div className="sampling-body" aria-live={playing && !hovered && !focused ? 'off' : 'polite'} key={topic}>
        {doc ? <SampleBody doc={doc} topic={topic} /> : <SamplePreview topic={topic} />}
      </div>
      <footer className="sampling-foot">
        <Link className="text-link" to={topicUrl} aria-label={'打开专题（' + topic + '）'}>打开专题 <ArrowRight size={15} aria-hidden /></Link>
        <div className="sampling-controls" role="group" aria-label="专题取样控制">
          <button className="icon-button" type="button" aria-label="上一个专题" title="上一个专题"
            onClick={() => setIndex(current => (current + rotation.length - 1) % rotation.length)}><ChevronLeft size={17} aria-hidden /></button>
          <span className="sampling-position readout">{safeIndex + 1}/{rotation.length}</span>
          <button className="icon-button" type="button" aria-label="下一个专题" title="下一个专题"
            onClick={() => setIndex(current => (current + 1) % rotation.length)}><ChevronRight size={17} aria-hidden /></button>
          {motion === 'running' && <button className="icon-button" type="button"
            aria-label={paused ? '播放专题轮播' : '暂停专题轮播'} aria-pressed={paused}
            title={paused ? '播放专题轮播' : '暂停专题轮播'} onClick={() => setPaused(value => !value)}>
            {paused ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}
          </button>}
        </div>
      </footer>
    </section>
  )
}