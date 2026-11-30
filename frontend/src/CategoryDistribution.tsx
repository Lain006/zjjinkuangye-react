import { useId, useState, type CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { withQuery, type Tally } from './api'
import { changeFilter } from './filters'
import { mineralFor } from './CoreColumn'

const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 1 })

// Topic distribution drawn as a core tray: segment length is the exact share of
// the visible document range, so the column reads like a logged drill core.
export default function CategoryDistribution({ items, total, params, visible }: {
  items: Tally[]; total: number; params: URLSearchParams; visible: boolean
}) {
  const id = useId()
  const [selected, setSelected] = useState(items[0]?.label ?? '')
  const [hovered, setHovered] = useState<string | null>(null)
  const shown = hovered ?? selected
  const current = items.find(item => item.label === shown) ?? items[0]
  const link = (label: string) => withQuery('/documents', changeFilter(params, 'topic', label))
  const reveal = visible ? 'true' : 'false'

  return (
    <section className="exhibit assay-exhibit" aria-labelledby={id}>
      <header className="exhibit-head">
        <div>
          <p className="kicker">编录 · 主题</p>
          <h2 id={id}>主题岩芯编录</h2>
          <p>每段岩芯的长度等于该主题在范围内收录的文献量，合计 {total.toLocaleString('zh-CN')} 条。</p>
        </div>
      </header>
      {items.length ? (
        <>
          <div className="assay-layout">
            <div className="tray-wrap" aria-hidden="true">
              <div className="tray-scale">
                {[0, .25, .5, .75, 1].map(fraction => (
                  <span key={fraction} style={{ left: fraction * 100 + '%' }} className="readout">
                    {Math.round(total * fraction).toLocaleString('zh-CN')}
                  </span>
                ))}
              </div>
              <div className="tray-barrel" data-visible={reveal}>
                {items.map((item, index) => {
                  const share = item.count / Math.max(1, total)
                  return (
                    <div key={item.label} className="tray-segment" data-shown={item.label === shown ? 'true' : undefined}
                      data-selected={item.label === selected ? 'true' : undefined}
                      style={{ flexGrow: Math.max(item.count, 0.6), '--segment': mineralFor(item.label, index) } as CSSProperties}
                      onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(item.label) }}
                      onPointerLeave={() => setHovered(value => (value === item.label ? null : value))}
                      onClick={() => setSelected(item.label)}>
                      {share >= 0.11 && <span className="tray-segment-value readout">{item.count}</span>}
                      <span className="tray-segment-cut" />
                    </div>
                  )
                })}
              </div>
              <p className="tray-caption">芯段长度 = 文献占比 · 悬停查看，点击锁定</p>
            </div>
            <div className="assay-readout">
              <p className="assay-readout-label">{current?.label}</p>
              <p className="assay-readout-figure">
                <strong className="readout">{current?.count.toLocaleString('zh-CN')}</strong>
                <span>条文献 · {percent.format((current?.count ?? 0) / Math.max(1, total))}</span>
              </p>
              <div className="assay-meter" aria-hidden="true">
                <span style={{ width: percent.format((current?.count ?? 0) / Math.max(1, total)), background: current ? mineralFor(current.label, items.indexOf(current)) : undefined }} />
              </div>
              <Link className="text-link" to={link(current?.label ?? '')}>沿此主题检索 <ArrowUpRight size={14} aria-hidden /></Link>
            </div>
          </div>
          <ul className="assay-legend" aria-label="各主题文献数量与占比">
            {items.map((item, index) => (
              <li key={item.label}>
                <button type="button" aria-pressed={item.label === selected}
                  data-shown={item.label === shown ? 'true' : undefined}
                  onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(item.label) }}
                  onPointerLeave={() => setHovered(value => (value === item.label ? null : value))}
                  onFocus={() => setHovered(item.label)}
                  onBlur={() => setHovered(value => (value === item.label ? null : value))}
                  onClick={() => setSelected(item.label)}>
                  <span className="legend-swatch" style={{ background: mineralFor(item.label, index) }} aria-hidden />
                  <span className="legend-name">{item.label}</span>
                  <span className="legend-count readout">{item.count.toLocaleString('zh-CN')}</span>
                  <span className="legend-share readout">{percent.format(item.count / Math.max(1, total))}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : <p className="muted chart-empty">暂无可汇总的主题。</p>}
    </section>
  )
}
