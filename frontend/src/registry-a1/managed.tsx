import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { adminApi, explainError, type RegistryDocument } from '../admin/api'
import type { Dossiers, RegistryRecord } from './api'

export function entry(doc: RegistryDocument): RegistryRecord {
  const {registry} = doc
  const sourceState = doc.status === 'draft' ? 'original-unconfirmed' :
    registry.aiState === 'pending' && doc.status === 'published' ? 'located-excerpt' : 'verified-release'
  return {...doc, topic:doc.topic ?? doc.category, evidenceLocator:doc.evidenceLocator ?? '',
    evidenceSourceUrl:doc.evidenceSourceUrl ?? null,sourceState,aiState:registry.aiState,keywords:[],
    catalogue:registry}
}

export async function managedDossiers(signal: AbortSignal): Promise<Dossiers> {
  const first = await adminApi.registryPage(1,signal)
  const records = first.items.map(entry)
  const seen = new Set(records.map(doc=>doc.id))
  for (let page=2; page<=Math.ceil(first.total/first.pageSize);page++) {
    const next = await adminApi.registryPage(page,signal)
    for (const doc of next.items) if (!seen.has(doc.id)) { seen.add(doc.id);records.push(entry(doc)) }
  }
  return {records,exercise:null}
}

export function RegistrySession({children}:{children:(onLogout:()=>void)=>ReactNode}) {
  const [authenticated,setAuthenticated] = useState<boolean|null>(null)
  const [password,setPassword] = useState('')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  useEffect(()=>{
    const controller = new AbortController()
    adminApi.session(controller.signal).then(setAuthenticated).catch(failure=>{
      if (!controller.signal.aborted) {setError(explainError(failure));setAuthenticated(false)}
    })
    function expired() { setAuthenticated(false);setError('管理员会话已过期，请重新登录。') }
    window.addEventListener('registry-session-expired',expired)
    return ()=>{controller.abort();window.removeEventListener('registry-session-expired',expired)}
  },[])
  async function login(event: FormEvent) {
    event.preventDefault()
    setBusy(true);setError('')
    try {setAuthenticated(await adminApi.signIn(password))}
    catch(failure){setError(explainError(failure))}
    finally{setPassword('');setBusy(false)}
  }
  if(authenticated) return <>{children(()=>{
    void adminApi.signOut().then(()=>{
      try {
        for (let i=sessionStorage.length-1;i>=0;i--) {
          const key=sessionStorage.key(i)
          if(key?.startsWith('field-registry:')) sessionStorage.removeItem(key)
        }
      } catch { /* Optional recovery storage. */ }
      setAuthenticated(false)
    }).catch(failure=>setError(explainError(failure)))
  })}{error&&<p role="alert">{error}</p>}</>
  return <main className="rg-room rg-managed" data-design="atlas"><div className="rg-room-inner">
    <div className="rg-headwrap"><section className="rg-heading"><div className="rg-titling">
      <a className="rg-home-link" href="/?object=archive">返回勘探手记</a>
      <h1>档案编目室</h1><p>The Field <em>Registry</em></p>
    </div></section></div>
    <article className="rg-reading rg-admission">
      <h2>管理员登录</h2>
      {authenticated===null ? <p role="status">正在检查管理员会话。</p> :
        <form className="rg-fields" onSubmit={login}><label>管理员口令
          <input type="password" autoComplete="current-password" value={password} required
            onChange={e=>setPassword(e.target.value)}/></label>
          <button className="rg-dark-btn" disabled={busy}>{busy?'正在登录':'进入案台'}</button>
        </form>}
      {error&&<p className="rg-error" role="alert">{error}</p>}
    </article>
  </div></main>
}
