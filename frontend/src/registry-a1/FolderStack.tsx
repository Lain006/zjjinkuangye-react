import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { groups, inGroup, quantity, romans, type Group } from './groups'
import { Archipelago } from './Archipelago'
import type { RegistryRecord } from './api'

interface Props {
  records: RegistryRecord[]
  active: number | null
  onOpen: (group: number) => void
  onPlate: () => void
  ready: boolean
  opened: boolean
}
function Folder({ group, i, records, active, onOpen, onPlate, ready, opened }: Props & { group: Group, i: number }) {
  const items = inGroup(records, group)
  const [hover, setHover] = useState(false)
  const intent = useRef<number | undefined>(undefined)
  function clearIntent() {
    window.clearTimeout(intent.current)
    setHover(false)
  }
  useEffect(() => () => window.clearTimeout(intent.current), [])
  // FolderFx._initEvents, Copyright 2017 Codrops, MIT. Exiting cancels the pending intent.
  function hoverStart(pointer: string) {
    if (pointer !== 'mouse') return
    window.clearTimeout(intent.current)
    intent.current = window.setTimeout(() => setHover(true), 75)
  }
  return <><div className={'rg-file rg-' + group.className} data-folder={group.key}
    data-hover={hover ? 'true' : undefined} data-active={active === i ? 'true' : undefined}
    style={{'--file': i} as CSSProperties}>
    <div className="rg-file-back" aria-hidden="true"/>
    <div className="rg-slip-fan" aria-hidden="true">
      {['出处','摘录','编目'].map((label, j, all) => {
        // DeviFx._in semicircle and reverse stagger, adapted to the sleeve's smaller radius.
        const angle = (j + .5) * Math.PI / all.length
        return <i key={label} style={{'--fan-x': Math.round(27 * Math.cos(angle)) + 'px',
          '--fan-y': Math.round(-27 * Math.sin(angle)) + 'px', '--lag': (all.length - 1 - j) * 40 + 'ms', '--slip': j} as CSSProperties}>{label}</i>
      })}
    </div>
    <button className="rg-file-tab" data-testid="folder-tab" aria-expanded={active === i}
      disabled={!items.length} onClick={() => onOpen(i)} onPointerEnter={e => hoverStart(e.pointerType)} onPointerLeave={clearIntent}
      onFocus={e => {if (e.target.matches(':focus-visible')) setHover(true)}} onBlur={clearIntent}>
      <i>{romans[i]}</i><span>{group.tab}</span><b>{ready ? quantity(items.length) : '—'}</b>
    </button>
  </div><div className={'rg-file rg-flap-frame rg-' + group.className} data-hover={hover ? 'true' : undefined}
    data-flap={group.key} data-active={active === i ? 'true' : undefined} style={{'--file':i} as CSSProperties}>
    <div className="rg-cover">
      <div className="rg-spine" aria-hidden="true"><i/><i/></div>
      {i !== 0 && <span className="rg-inside-title" aria-hidden="true">{group.english}</span>}
      {i === 0 && <div className="rg-cover-details" inert={opened}>
        <div className="rg-cover-title">
          <div className="rg-case-id"><span>INDONESIA</span><i/>来源核验卷</div>
          <div className="rg-case-name">印度尼西亚<br/><em>镍矿资料</em></div>
          <div className="rg-cover-caption">Indonesian Nickel Dossier</div>
          <button disabled={!items.length} className="rg-open-bundle" onPointerEnter={e => hoverStart(e.pointerType)} onPointerLeave={clearIntent}
            onClick={() => onOpen(0)}>抽取核验单 <ArrowUpRight size={16}/></button>
        </div>
        <button className="rg-cover-map" onClick={onPlate} title="展开群岛地理索引附图">
          <i className="rg-paperclip" aria-hidden="true"/>
          <span className="rg-plate-head"><b>Archipel indonésien</b><i>Géographie</i></span>
          <Archipelago/><span className="rg-plate-foot">印度尼西亚群岛 <i>地理索引附图</i></span>
        </button>
        <div className="rg-tie" aria-hidden="true"><i/><b/><i/></div>
      </div>}
    </div>
  </div></>
}
export function FolderStack(props: Props) {
  return <div data-testid="registry-stack" className="rg-stack">{groups.map((group, i) =>
    <Folder key={group.key} group={group} i={i} {...props}/>)}</div>
}
