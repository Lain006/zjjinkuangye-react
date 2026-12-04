import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { motion, type Transition } from 'motion/react'
import type { Topic } from '../../../backend/src/topics'
import type { ResearchDocument } from '../../../backend/src/research'
import { relationId, visibleRelations, type Catalogue, type Pair } from './graphIndex'
import {
  connection, contour, labelCapacity, mapProjection, mapRegions, overviewMarks, termPositions,
  type Point, type Size,
} from './plateLayout'

export type PlateEntry = { term: string; count: number }

type Props = {
  catalogue: Catalogue
  topic?: Topic
  term?: string
  entries: PlateEntry[]
  documents: ResearchDocument[]
  selectedPair?: Pair
  still: boolean
  chooseTopic: (topic: Topic) => void
  chooseTerm: (term: string) => void
  compare: (a: string, b: string) => void
}
type Hover = { scope: string; kind: 'term' | 'topic' | 'line'; id: string }

const easing: Transition = { duration: .38, ease: [.22, .8, .26, 1] }
const instant: Transition = { duration: 0 }

export default function ResearchPlate({
  catalogue, topic, term, entries, documents, selectedPair, still, chooseTopic, chooseTerm, compare,
}: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })
  const [hover, setHover] = useState<Hover>()
  const hatch = useId()
  const grid = useId()
  const scope = JSON.stringify([topic, term, entries.map(entry => entry.term)])
  const active = hover?.scope === scope ? hover : undefined
  const regions = useMemo(() => mapRegions(size), [size])
  const activeRegion = topic ? regions[catalogue.topics.findIndex(item => item.topic === topic)] : undefined
  const { x, y, scale } = mapProjection(size, activeRegion, Boolean(term))
  const inDetail = Boolean(topic || term)
  const frame = still ? instant : easing
  const marks = useMemo(() => {
    const visible = entries.slice(0, labelCapacity(size.width, Boolean(term)) + Number(Boolean(term)))
    return termPositions(size, visible.length, Boolean(term)).map((position, index) => ({
      ...position, ...visible[index],
    }))
  }, [entries, size, term])
  const positions = useMemo(() => new Map(marks.map(mark => [mark.term, mark])), [marks])
  const relations = useMemo(() => visibleRelations(documents, marks.map(mark => mark.term)), [documents, marks])
  const selected = selectedPair ? relationId(selectedPair.a, selectedPair.b) : undefined
  const activeTerm = active?.kind === 'term' ? active.id : undefined
  const activeLine = active?.kind === 'line' ? active.id : undefined
  const floatingEdge = relations.find(edge => edge.id === (activeLine ?? selected))
  const touches = (pair: Pair, key: string | undefined) => pair.a === key || pair.b === key
  const main = relations.filter(edge => touches(edge, term))
  const secondaryLimit = size.width < 520 ? term ? 2 : 7 : term ? 5 : 10
  const secondary = relations.filter(edge => !touches(edge, term)).slice(0, secondaryLimit)
  const base = new Set([...main, ...secondary].map(edge => edge.id))
  // Give the visible focus paths the foreground hit area when wider touch targets cross.
  const paintOrder = [...relations].sort((a, b) =>
    Number(touches(a, term)) - Number(touches(b, term)) || a.count - b.count,
  )
  const connected = new Set(relations.filter(edge => activeTerm && touches(edge, activeTerm)).flatMap(edge => [edge.a, edge.b]))

  useLayoutEffect(() => {
    const element = stage.current
    if (!element) return
    const observer = new ResizeObserver(([{ contentRect }]) => {
      setSize(previous => previous.width === contentRect.width && previous.height === contentRect.height
        ? previous : { width: contentRect.width, height: contentRect.height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  function setInterest(kind: Hover['kind'], id: string) {
    setHover({ scope, kind, id })
  }

  function seek(each: Point) {
    return { x: each.x, y: each.y }
  }

  const revealFrom = activeRegion ? seek(activeRegion) : undefined

  return <div ref={stage} className="rp-graph" data-mode={term ? 'focus' : topic ? 'topic' : 'overview'}
    aria-label={term ? term + '的关联图' : topic ? topic + '研究词图' : '七个合规主题知识全景'}
    role="group">
    {size.width > 0 && size.height > 0 && <>
      <svg className="rp-field" aria-hidden="true" width={size.width} height={size.height}>
        <defs>
          <pattern id={grid} width="44" height="44" patternUnits="userSpaceOnUse">
            <path d="M 44 1 H 1 V 44 M 18 22 H 26 M 22 18 V 26" fill="none" stroke="currentColor" strokeWidth=".5" />
          </pattern>
          <pattern id={hatch} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
            <path d="M 0 0 V 5" stroke="currentColor" strokeWidth=".45" />
          </pattern>
        </defs>
        <rect className="rp-survey-grid" x="0" y="0" width="100%" height="100%" fill={`url(#${grid})`} />
        <motion.g initial={false} animate={{ x, y, scale }} transition={frame} style={{ transformOrigin: '0 0' }}
          className="rp-terrain" data-local={inDetail}>
          {regions.map((region, index) => {
            const territory = catalogue.topics[index]
            const lit = territory.topic === topic || active?.kind === 'topic' && active.id === territory.topic
            return <g key={territory.topic} className="rp-territory" data-mineral={index % 3}
              data-highlight={lit} data-empty={!territory.entries.length}>
              <path className="rp-bank" d={contour(region, 1.015)} />
              <path className="rp-bank-hatch" d={contour(region)} fill={`url(#${hatch})`} />
              {[.96, .89, .81, .74].map(level => <path key={level} className="rp-contour" d={contour(region, level)} />)}
              <path className="rp-outer-contour" d={contour(region, 1.085)} />
              {overviewMarks(region, territory.entries.length).map((point, i) =>
                <circle className="rp-grain" key={territory.entries[i].term} cx={point.x} cy={point.y}
                  r={(territory.entries[i].topics.find(item => item.topic === territory.topic)?.count ?? 0) > 1 ? 2.2 : 1.25} />)}
            </g>
          })}
        </motion.g>
        <path className="rp-register-ticks" d={`M 12 31 V 12 H 31 M ${size.width - 31} 12 h 19 v 19
          M 12 ${size.height - 31} v 19 h 19 M ${size.width - 31} ${size.height - 12} h 19 v -19`} fill="none" />
      </svg>
      <div className="rp-markers">
        {!inDetail ? regions.map((region, index) => {
          const item = catalogue.topics[index]
          return <motion.div key={item.topic} className="rp-mark" animate={seek(region)}
            initial={revealFrom ?? false} transition={frame}>
            <button type="button" className="rp-region" data-topic={item.topic}
              onPointerEnter={event => { if (event.pointerType === 'mouse') setInterest('topic', item.topic) }}
              onPointerLeave={() => setHover(undefined)}
              onFocus={() => setInterest('topic', item.topic)} onBlur={() => setHover(undefined)}
              onClick={() => { setHover(undefined); chooseTopic(item.topic) }}>
              <span className="rp-region-point" aria-hidden="true" />
              <strong>{item.topic}</strong>
              <small>{item.entries.length ? `${item.entries.length} 词 · ${item.documents.length} 篇` : '暂无编目'}</small>
              {item.leaders.length > 0 && <span className="rp-region-example" aria-hidden="true">{item.leaders.join(' · ')}</span>}
            </button>
          </motion.div>
        }) : marks.map(mark => {
          const lit = mark.term === activeTerm || connected.has(mark.term) || Boolean(floatingEdge && touches(floatingEdge, mark.term))
          const center = mark.term === term
          return <motion.div key={mark.term} className="rp-mark" animate={seek(mark)}
            initial={!still && revealFrom ? revealFrom : false} transition={frame}>
            <button type="button" className={center ? 'rp-word rp-current-word' : 'rp-word'}
              data-term={mark.term} data-highlight={lit} aria-pressed={center}
              onPointerEnter={event => { if (event.pointerType === 'mouse') setInterest('term', mark.term) }}
              onPointerLeave={() => setHover(undefined)}
              onFocus={() => setInterest('term', mark.term)} onBlur={() => setHover(undefined)}
              onClick={() => { setHover(undefined); chooseTerm(mark.term) }}>
              <span className="rp-word-name">{mark.term}</span><span className="rp-index-point" aria-hidden="true" />
              <small>{mark.count} 篇</small>
            </button>
          </motion.div>
        })}
      </div>
      {inDetail && <svg className="rp-relations" width={size.width} height={size.height} aria-label="同篇共现连线">
        {paintOrder.map(edge => {
          const a = positions.get(edge.a)
          const b = positions.get(edge.b)
          if (!a || !b) return null
          const lit = Boolean(activeTerm && touches(edge, activeTerm) || edge.id === activeLine || edge.id === selected)
          const baseline = base.has(edge.id)
          if (!baseline && !lit) return null
          const { path, x, y } = connection(a, b)
          const start = edge.b === term ? edge.b : edge.a
          const end = edge.b === term ? edge.a : edge.b
          const label = `查看${start}与${end}的共同文献 ${edge.count} 篇`
          const open = () => { setHover(undefined); compare(start, end) }
          const faint = Boolean((activeLine || activeTerm) && !lit)
          return <g className="rp-relation" key={edge.id} data-highlight={lit} data-faint={faint}
            data-main={touches(edge, term)} data-relation={edge.id}>
            <motion.path className="rp-evidence-stroke" initial={false} animate={{ d: path }} d={path}
              transition={frame} strokeWidth={edge.count > 1 ? 1.75 : 1.04} aria-hidden="true" />
            <motion.path className="rp-evidence-hit" initial={false} animate={{ d: path }} d={path}
              transition={frame} role="button" tabIndex={baseline || edge.id === selected ? 0 : -1} aria-label={label}
              onPointerEnter={event => { if (event.pointerType === 'mouse') setInterest('line', edge.id) }}
              onPointerLeave={() => setHover(undefined)}
              onFocus={() => setInterest('line', edge.id)} onBlur={() => setHover(undefined)}
              onKeyDown={event => {
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                open()
              }}
              onClick={open}>
              <title>{label}</title>
            </motion.path>
            {(edge.id === activeLine || edge.id === selected || edge.count > 1 && touches(edge, term) && !faint) &&
              <g className="rp-line-note" aria-hidden="true" transform={`translate(${x} ${y})`}>
                <rect x="-13" y="-10" width="26" height="20" /><text textAnchor="middle" y="4">{edge.count}</text>
              </g>}
          </g>
        })}
      </svg>}
      {inDetail && !marks.length && <p className="rp-blank">这个主题暂无可公开的研究词</p>}
    </>}
  </div>
}
