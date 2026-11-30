import { Pause, Play } from 'lucide-react'
import { toggleStageMotion, useStageMotion } from './stageMotion'
import './stage.css'

export function StageMotionControl() {
  const motion = useStageMotion()
  const running = motion === 'running'
  const label = motion === 'reduced' ? '已遵循系统减少动效设置' : running ? '暂停全站动效' : '恢复全站动效'
  return (
    <button className="stage-motion-control" type="button" aria-label={label} title={label}
      aria-pressed={!running} disabled={motion === 'reduced'} onClick={toggleStageMotion}>
      {running ? <Pause size={13} aria-hidden /> : <Play size={13} aria-hidden />}
      <span className="stage-motion-text">{motion === 'reduced' ? '动效已减弱' : running ? '暂停动效' : '播放动效'}</span>
    </button>
  )
}
