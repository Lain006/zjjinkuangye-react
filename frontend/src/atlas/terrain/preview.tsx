import { createRoot } from 'react-dom/client'
import { TerrainPlate, type TerrainStudy } from './TerrainPlate'

const root=document.getElementById('root')
if(root)createRoot(root).render(<TerrainPlate sampleNavigation study={document.body.dataset.study as TerrainStudy} />)
