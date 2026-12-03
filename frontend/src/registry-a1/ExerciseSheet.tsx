import { useState } from 'react'
import { CornerUpLeft, Stamp } from 'lucide-react'
import { type Exercise, type ExerciseAction, writeExercise } from './api'
interface Props { exercise: Exercise, onUpdate: (next: Exercise) => void, onReload: () => Promise<Exercise>, onClose: () => void }
export function ExerciseSheet({ exercise, onUpdate, onReload, onClose }: Props) {
  const [note, setNote] = useState(exercise.note)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [stamped, setStamped] = useState(false)
  const archived = exercise.state === 'archived'
  const dirty = note !== exercise.note
  async function submit(action: ExerciseAction) {
    if (busy) return
    setBusy(true); setMessage(''); setError(''); setStamped(false)
    try {
      const result = await writeExercise(action, exercise.revision, note)
      onUpdate(result)
      setNote(result.note)
      setStamped(action === 'archive' && result.state === 'archived')
      setMessage(action === 'archive' ? '归档已写入独立测试库。' : action === 'restore' ? '已从测试归档取回。' : '试卷备注已保存。')
    } catch (e) { setError(e instanceof Error ? e.message : '未收到保存确认。') }
    finally { setBusy(false) }
  }
  async function reload() {
    setBusy(true); setMessage(''); setStamped(false)
    try { const next = await onReload(); setNote(next.note); setError(''); setMessage('已重读测试库。') }
    catch { setError('重读失败，请稍后重试。') }
    finally { setBusy(false) }
  }
  return <article className="rg-reading rg-exercise" data-testid="registry-exercise" aria-labelledby="rg-ex-title">
    <div className="rg-paperband"><span>Registry proof sheet</span><button data-testid="registry-close" onClick={onClose}><CornerUpLeft size={14}/> 合卷归位</button></div>
    <div className="rg-reading-body"><div className="rg-sheet-main">
      <span className="rg-eyebrow"><i/>独立测试库 · 第 {exercise.revision} 版</span>
      <h2 id="rg-ex-title" tabIndex={-1}>归档试卷</h2><p>在这张试卷上记录备注、归档或取回。馆藏原件保持只读。</p>
      <label className="rg-note-label" htmlFor="rg-note">编目备注</label>
      <textarea id="rg-note" disabled={busy || archived} value={note} maxLength={300} onChange={e => {setNote(e.target.value); setMessage(''); setStamped(false)}}/>
      <div className="rg-ex-actions"><button className="rg-dark-btn" disabled={busy || archived || !dirty} onClick={() => void submit('edit')}>保存备注</button>
        <button disabled={busy || dirty} onClick={() => void submit(archived ? 'restore' : 'archive')}>{archived ? '取回试卷' : '归档试卷'}</button></div>
    </div><aside className="rg-evidence-card rg-stamp-card"><i className="rg-paperclip" aria-hidden="true"/><span className="rg-card-serial">FILING RECEIPT</span><h3>归档回执</h3>
       <div className="rg-proof-mark" data-testid="registry-stamp" data-stamped={stamped} data-archived={archived}><Stamp size={22}/>{archived ? '试卷已归档' : '试卷待归档'}</div>
       <div role="status" className="rg-write-status">{message}</div>{error && <p role="alert" className="rg-error">{error}</p>}
       <button className="rg-unfold" disabled={busy} onClick={() => void reload()}>重读试卷</button>
     </aside></div></article>
}
