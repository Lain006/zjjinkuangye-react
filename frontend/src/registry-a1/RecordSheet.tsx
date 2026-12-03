import { sourceStates, type RegistryDocument } from '../admin/api'
import { useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, ChevronDown, CornerUpLeft } from 'lucide-react'
import { authorizationLabel, publicationLabel, sourceLabel, sourceLink, type RegistryRecord } from './api'
import { quantity, type Group } from './groups'
import { Archipelago } from './Archipelago'
import { PublicationSlip } from './PublicationSlip'

interface Props {
  current: RegistryRecord
  records: RegistryRecord[]
  group: Group
  onRecord: (record: RegistryRecord) => void
  onMove: (delta: number) => void
  onClose: () => void
  onPlate: () => void
  onEdit?: () => void
  onUpdate?: (next:RegistryDocument) => void
}
export function RecordSheet({ current: record, records, group, onRecord, onMove, onClose, onPlate, onEdit, onUpdate }: Props) {
  const [unfolded, setUnfolded] = useState(false)
  const link = sourceLink(record.sourceUrl)
  const evidenceLink = sourceLink(record.evidenceSourceUrl)
  const isRoadmap = record.id === 'legacy-31' && (!record.catalogue || record.catalogue.sourceState === 'link-dead')
  return <article className="rg-reading" data-testid="registry-sheet" aria-labelledby="rg-read-title">
    <div className="rg-paperband"><span>{group.english}</span><button onClick={onClose} data-testid="registry-close"><CornerUpLeft size={14}/> 合卷归位</button></div>
    <div className="rg-reading-body">
      <div className="rg-sheet-main">
        <span className="rg-eyebrow"><i/>编目核对单 · {record.id}</span>
        <h2 id="rg-read-title" tabIndex={-1}>{record.title}</h2>
        <div className="rg-verdict"><b>{record.catalogue ? sourceStates[record.catalogue.sourceState] : sourceLabel[record.sourceState]}</b><span>{publicationLabel[record.status]}</span></div>
        <dl className="rg-biblio">
          <dt>来源机构</dt><dd>{record.sourceName || '未登记'}</dd>
          <dt>资料日期</dt><dd>{record.publishDate?.slice(0,10) || '原件日期未确认'}</dd>
          <dt>地区／主题</dt><dd>{[record.region, record.topic].filter(Boolean).join(' ／ ') || '未登记'}</dd>
          <dt>AI 使用</dt><dd>{authorizationLabel[record.aiState]}</dd>
        </dl>
        {onEdit && <button className="rg-dark-btn" onClick={onEdit}>编辑核验表</button>}
        {record.catalogue && onUpdate && <PublicationSlip record={record} meta={record.catalogue} onUpdate={onUpdate}/>}
        {record.catalogue && record.status === 'published' && <a className="rg-source-link"
          href={'/documents/'+encodeURIComponent(record.id)+'?'+new URLSearchParams({registryReturn:'/registry?'+new URLSearchParams({file:record.id})})}>查看公开文献 <ArrowUpRight size={15}/></a>}
        {link && <a className="rg-source-link" href={link} target="_blank" rel="noreferrer">{isRoadmap ? '查看原登记链接（已失效）' : '打开登记来源'} <ArrowUpRight size={15}/></a>}
      </div>
      <aside className="rg-evidence-card">
        <i className="rg-paperclip" aria-hidden="true"/>
        <span className="rg-card-serial">SOURCE COLLATION</span>
        <h3>{isRoadmap ? '原件核验笺' : '原文摘录笺'}</h3>
        {isRoadmap
          ? <><p>原登记地址失效，路线图原件尚未确认。同题的能源与矿产资源部新闻稿另卷编目。</p>
            <button className="rg-source-map" onClick={onPlate}><Archipelago/><span>展开群岛地理索引 <ArrowUpRight size={13}/></span></button></>
          : <><blockquote>{record.excerpt || '此件未登记可显示的摘录。'}</blockquote>
            <div className="rg-locator"><Bookmark size={14}/><span>{record.evidenceLocator || '定位待补'}</span></div>
            {evidenceLink && <a className="rg-source-link" href={evidenceLink} target="_blank" rel="noreferrer">核对引文来源 <ArrowUpRight size={14}/></a>}</>}
        <button className="rg-unfold" aria-expanded={unfolded} onClick={() => setUnfolded(!unfolded)}><ChevronDown size={15}/> {unfolded ? '折回编目附签' : '展开编目附签'}</button>
        {unfolded && <div className="rg-folded"><b>编目摘要</b><p>{record.summary || '暂无摘要。'}</p>
          {record.keywords?.length > 0 && <small>关键词 {record.keywords.join(' · ')}</small>}</div>}
      </aside>
    </div>
    <div className="rg-sheet-foot">
      {records.length > 1 ? <label>卷内件目 <select aria-label="选择卷内文献" value={record.id} onChange={e => {
        const next = records.find(r => r.id === e.target.value)
        if (next) onRecord(next)
      }}>{records.map((r, i) => <option key={r.id} value={r.id}>{quantity(i+1)} · {r.title}</option>)}</select></label>
      : <span className="rg-foot-sig">The Field Registry</span>}
      <div><button onClick={() => onMove(-1)} aria-label="上一件"><ArrowLeft size={16}/></button><button onClick={() => onMove(1)}>下一件 <ArrowRight size={16}/></button></div>
    </div>
  </article>
}
