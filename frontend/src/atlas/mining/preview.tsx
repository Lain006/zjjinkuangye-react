import { createRoot } from 'react-dom/client'
import { MiningAtlas } from './MiningAtlas'
import './mining.css'

const container=document.getElementById('root')
if(container)createRoot(container).render(<MiningAtlas/>)
