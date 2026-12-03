import ExpeditionShell from '../ExpeditionShell'
import { MiningAtlas } from './MiningAtlas'
import './mining.css'

export default function MiningMapPage() {
  return <ExpeditionShell surface="map" position="第二站 / 全球勘探图">
    <MiningAtlas integrated />
  </ExpeditionShell>
}
