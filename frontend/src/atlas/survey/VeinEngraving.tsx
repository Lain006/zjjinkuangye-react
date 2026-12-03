import { useId, useMemo, type CSSProperties } from 'react'
import type { Tally } from '../../api'
import { plateDimensions, printBed, printVeins, topicPigments } from './veinGeometry'

const rocks = ['#c4a986', '#baa686', '#a9a090', '#bdac94', '#a79b85', '#8f8371']
const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 1 })

interface EngravingProps {
  items: Tally[]
  shares: readonly number[]
  total: number
  compact: boolean
  tracing: boolean
  active: string | undefined
  selected: string | undefined
  previewed: string | undefined
  flow: { label: string; cycle: number } | null
  hovered: string | null
  pulse: number
  onExitTrace: () => void
  onChoose: (label: string) => void
  onPreview: (label: string, pointerType: string) => void
  onFocus: (label: string | null) => void
}

export { percent as veinPercent }

export default function VeinEngraving({
  items, shares, total, compact, tracing, active, selected, previewed, flow, hovered, pulse,
  onExitTrace, onChoose, onPreview, onFocus,
}: EngravingProps) {
  const id = useId()
  const plate = useMemo(() => plateDimensions(compact), [compact])
  const bed = useMemo(() => printBed(plate), [plate])
  const veins = useMemo(() => printVeins(shares, plate), [shares, plate])
  const { width, height, start, end, labelX, labelY, labelStep } = plate
  const figureStyle = { '--survey-wash-travel': width + 120 + 'px' } as CSSProperties

  return <svg className="survey-engraving" viewBox={`0 0 ${width} ${height}`} style={figureStyle}
    role="group" aria-label="按文献数量分岔的主题矿脉" data-tracing={tracing}
    data-composition={compact ? 'compact' : 'foldout'}>
    <defs>
      {[-23, 14, 42].map((angle, index) => <pattern key={angle} id={id + '-rock-' + index}
        width="8.6" height={5 + index * 1.3} patternUnits="userSpaceOnUse" patternTransform={`rotate(${angle})`}>
        <path d="M0 .5H8.6M1.5 3.2h2.8" fill="none" stroke="#61513d" strokeWidth=".56" opacity=".6" />
        <path d="M0 4.7h1m3.8-1.2h1.1" fill="none" stroke="#f9edd5" strokeWidth=".8" />
      </pattern>)}
      <pattern id={id + '-flecks'} width="21" height="16" patternUnits="userSpaceOnUse">
        <path d="m1 4 3-.8m3 8 2 1m3-7 3 .4m-2 5 1-.4m4 5 2-.5m-8-14 1-.4"
          fill="none" stroke="#3f3328" strokeWidth=".82" opacity=".72" />
        <path d="m2 13 1-.5m6-6 2-.7m6 1 2-.5" fill="none" stroke="#faf0d7" strokeWidth="1.15" />
      </pattern>
      <clipPath id={id + '-cut'}><path d={bed.shell} /></clipPath>
      {tracing && <>
        <linearGradient id={id + '-wash-edge'}>
          <stop stopColor="white" offset="86%" /><stop stopColor="white" stopOpacity=".68" offset="94%" />
          <stop stopColor="white" stopOpacity="0" offset="100%" />
        </linearGradient>
        <mask id={id + '-wash'} x="0" y="0" width={width} height={height} maskUnits="userSpaceOnUse">
          <rect className="survey-ink-wash" x={-width - 120} y="0" width={width + 120} height={height}
            fill={`url(#${id}-wash-edge)`} onAnimationEnd={onExitTrace} />
        </mask>
      </>}
      {items.map(({ label }, index) => {
        const pigment = topicPigments[label] ?? topicPigments['其他']
        return <g key={label}>
          <linearGradient id={id + '-color-' + index} x1="8%" y1="3%" x2="82%" y2="96%">
            <stop offset="0%" stopColor={pigment.color} stopOpacity=".92" />
            <stop offset="29%" stopColor={pigment.color} stopOpacity=".66" />
            <stop offset="52%" stopColor={pigment.color} stopOpacity=".85" />
            <stop offset="70%" stopColor={pigment.color} stopOpacity=".72" />
            <stop offset="100%" stopColor={pigment.color} stopOpacity=".94" />
          </linearGradient>
          <pattern id={id + '-vein-' + index} width="6.4" height="4.4" patternUnits="userSpaceOnUse" patternTransform={`rotate(${pigment.angle})`}>
            <path d="M0 .7H6.4M.7 2.7h3.8" stroke="#422c1e" strokeWidth=".52" opacity=".67" />
            <path d="M3.9 3.55h1.4" stroke="#fff3d6" strokeWidth=".85" />
          </pattern>
        </g>
      })}
    </defs>
    <g aria-hidden="true" pointerEvents="none">
      <path className="survey-plate-rule" d={`M${start} 27H${width - 18}M${start} ${height - 14}H${width - 18}M${end + 9} 27V${height - 14}`} />
      {Array.from({ length: 35 }, (_, index) => {
        const x = start + (end - start) * index / 34
        const tick = index % 5 === 0 ? 7 : 3
        return <path className="survey-plate-rule" key={index} d={`M${x} 27v${tick}M${x} ${height - 14}v${-tick}`} />
      })}
      <path d={bed.shell} fill="#dfceb0" />
      {bed.strata.map((shape, index) => <g key={index}>
        <path d={shape} fill={rocks[index]} fillOpacity={index % 3 === 1 ? .27 : .39} stroke="#756347" strokeOpacity=".32" strokeWidth=".85" />
        <path d={shape} fill={`url(#${id}-rock-${index % 3})`} opacity={index % 3 === 1 ? .3 : .43} />
      </g>)}
      <path d={bed.shell} fill={`url(#${id}-flecks)`} opacity=".25" />
      {bed.seams.map((d, index) => <path key={index} d={d} fill="none" stroke="#735d46"
        strokeWidth={index % 5 === 0 ? .82 : .52} opacity={index % 5 === 0 ? .46 : .25} />)}
      <g clipPath={`url(#${id}-cut)`} fill="none" stroke="#604a33" opacity=".38">
        <path d={`M${start + (end - start) * .30} 25l-12 ${height * .33} 7 19-16 ${height * .63}`}
          strokeWidth="1.1" strokeDasharray="8 2 1 3" />
        <path d={`M${start + (end - start) * .67} 22l21 ${height * .29}-5 13 23 ${height * .65}`}
          strokeWidth="1.02" />
      </g>
      <path d={bed.edge} fill="none" stroke="#705a44" strokeWidth="1.3" />
      <path d={`M${start} ${height - 28}H${end}`} stroke="#705a44" strokeWidth="1.1" />
      {total === 0 && <text className="survey-empty-ink" x={(start + end) / 2} y={height * .48} textAnchor="middle">当前范围无文献</text>}
      {tracing && veins.map(({ center, width: band }, index) => band > 0 &&
        <path key={index} className="survey-scribing" d={center} pathLength="1" />)}
    </g>
    {items.map(({ label, count }, index) => {
      const vein = veins[index]
      const marked = active === label
      const available = count > 0
      const pigment = topicPigments[label] ?? topicPigments['其他']
      const y = labelY + index * labelStep
      const [x, outlet] = vein.exit
      const leader = `M${x - 2} ${outlet}h6L${labelX - 10} ${y}h8`
      const share = percent.format(total ? count / total : 0)
      const countText = count.toLocaleString('zh-CN')
      const buttonName = compact ? `${pigment.short} ${countText} 条 · ${label} · ${share}`
        : `选择主题 ${label}，${countText} 条，${share}`
      const isHoverFlow = hovered === label
      return <g key={label} className="vein-branch" data-active={marked} data-muted={Boolean(previewed && !marked)}
        data-zero={!available} data-width={vein.width} data-label={label}
        style={{ '--ore-color': pigment.color } as CSSProperties}
        role={available ? 'button' : undefined} tabIndex={available ? 0 : undefined}
        aria-label={available ? buttonName : undefined}
        aria-pressed={available ? selected === label : undefined}
        aria-hidden={!available || undefined}
        onClick={available ? () => onChoose(label) : undefined}
        onPointerEnter={available ? event => onPreview(label, event.pointerType) : undefined}
        onFocus={available ? event => { if (event.currentTarget.matches(':focus-visible')) onFocus(label) } : undefined}
        onBlur={available ? () => onFocus(null) : undefined}
        onKeyDown={available ? event => {
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          if (!event.repeat) onChoose(label)
        } : undefined}>
        {vein.width > .02 && <g className="survey-banded" mask={tracing ? `url(#${id}-wash)` : undefined} pointerEvents="none">
          <path className="survey-mineral" d={vein.shape} fill={`url(#${id}-color-${index})`} />
          <path className="survey-wet-edge" d={vein.shape} fill={pigment.color} />
          <path className="survey-etch" d={vein.shape} fill={`url(#${id}-vein-${index})`} />
          <path className="survey-sediment" d={vein.shape} fill={`url(#${id}-flecks)`} />
          {vein.laminae.map((d, layer) => <path className="survey-lamina" key={layer} d={d} data-pale={layer % 3 === 0} />)}
          <path className="survey-vein-edge" d={vein.shape} />
        </g>}
        {available && <path className="survey-vein-hit" d={vein.shape} fill="transparent" stroke="transparent" strokeWidth="6" />}
        {available && selected === label && !hovered && !tracing && pulse > 0 &&
          <path key={pulse} className="vein-pulse" d={vein.center} pathLength="1" />}
        {available && !tracing && (isHoverFlow || flow?.label === label) &&
          <path key={isHoverFlow ? 'hover' : flow?.cycle} className={`vein-flow vein-flow--${isHoverFlow ? 'hover' : 'idle'}`}
            strokeWidth={Math.min(vein.width * .3, compact ? 2 : 3.1)}
            d={vein.center} pathLength="1" />}
        {available && <>
          <path className="survey-leader-ink" d={leader} pathLength="1" />
          <path className="survey-leader-accent" d={leader} pathLength="1" />
          <circle className="survey-leader-pin" cx={x - 2} cy={outlet} r={compact ? 2.3 : 3} />
        </>}
        <g className="vein-end" transform={`translate(${labelX},${y})`}>
          {available && <rect className="survey-reading-hit" x="-3" y={-labelStep / 2} width={width - labelX - 12}
            height={labelStep} fill="transparent" />}
          <path className="survey-register" d={`M0 0h${compact ? 5 : 8}`} />
          <text className="survey-theme-name" x={compact ? 10 : 15} y={compact ? 5 : -1}>{compact ? pigment.short : label}</text>
          <text className="survey-theme-size" x={compact ? width - labelX - 14 : 15} y={compact ? 5 : 17}
            textAnchor={compact ? 'end' : 'start'}>{compact ? countText : `${countText} 条 · ${share}`}</text>
        </g>
      </g>
    })}
  </svg>
}
