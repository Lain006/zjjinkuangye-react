import { useState } from 'react'
import { adminApi, AdminApiError, explainError, type RegistryAction, type RegistryDocument, type RegistryMeta } from '../admin/api'
import type { RegistryRecord } from './api'

const receipts = {
  publish:'已正式发布，可在公开馆藏检索。',
  withdraw:'已撤回至草稿，公开馆藏已移除本件。',
  archive:'卷宗已归档。', grant:'本版已核摘录的使用授权已登记。', revoke:'本件 AI 外发授权已撤销。',
} as const
type Decision = 'grant' | 'revoke'

export function PublicationSlip({record, meta, onUpdate}:{
  record:RegistryRecord; meta:RegistryMeta; onUpdate:(next:RegistryDocument)=>void
}) {
  const [basis,setBasis] = useState('')
  const [busy,setBusy] = useState(false)
  const [issue,setIssue] = useState('')
  const [receipt,setReceipt] = useState('')
  const verified = meta.sourceState === 'excerpt-verified'
  const authorized = meta.authorization?.decision === 'grant' && meta.authorization.sourceRevision === meta.sourceRevision
  async function apply(action: RegistryAction | Decision) {
    if (busy) return
    setBusy(true);setIssue('');setReceipt('')
    try {
      const decision = action === 'grant' || action === 'revoke'
      const next = decision
        ? await adminApi.saveRegistry(record.id,{revision:meta.revision,fields:{},authorization:{decision:action,basis:basis.trim()}})
        : await adminApi.registryAction(record.id,action,meta.revision)
      onUpdate(next)
      if (decision) setBasis('')
      setReceipt(receipts[action])
    } catch (failure) {
      setIssue(explainError(failure))
      if (failure instanceof AdminApiError && failure.code === 'VERSION_CONFLICT') {
        try {
          onUpdate(await adminApi.registryDocument(record.id))
          setIssue('该件已有新版。已读取最新卷宗，请重新核对后操作。')
          setBasis('')
        } catch { setIssue('该件已有新版，暂时无法读取。请刷新卷宗后再操作。') }
      }
    } finally { setBusy(false) }
  }
  return <details className="rg-publication rg-fields">
    <summary>发布与 AI 授权</summary>
    <p>卷宗 v{meta.revision} · 来源 v{meta.sourceRevision}</p>
    {!verified && <p>发布与摘录授权前，请在核验表登记本版原句、出处和核验依据。</p>}
    <div className="rg-ex-actions">
      {record.status === 'published'
        ? <button type="button" disabled={busy} onClick={()=>void apply('withdraw')}>撤回至草稿</button>
        : <button type="button" disabled={busy||!verified} onClick={()=>void apply('publish')}>正式发布</button>}
      {record.status !== 'archived' && <button type="button" disabled={busy} onClick={()=>void apply('archive')}>归档卷宗</button>}
    </div>
    {meta.authorization && <p>来源 v{meta.authorization.sourceRevision} · {meta.authorization.decision==='grant'?'已签授权':'已撤销授权'}
      {meta.authorization.sourceRevision!==meta.sourceRevision && '（历史版本，现已失效）'}
      {' · '}{new Date(meta.authorization.decidedAt).toLocaleDateString('zh-CN')}<br/>{meta.authorization.basis}</p>}
    <label>授权依据<textarea aria-label="授权依据" rows={2} maxLength={1200} value={basis} disabled={busy}
      onChange={event=>setBasis(event.target.value)}/></label>
    <div className="rg-ex-actions">
      {authorized
        ? <button type="button" disabled={busy||!basis.trim()} onClick={()=>void apply('revoke')}>撤销本版授权</button>
        : <button type="button" disabled={busy||!verified||record.status==='archived'||!basis.trim()} onClick={()=>void apply('grant')}>授权本版摘录</button>}
    </div>
    {receipt && <p role="status">{receipt}</p>}
    {issue && <p className="rg-error" role="alert">{issue}</p>}
  </details>
}
