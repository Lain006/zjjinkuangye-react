import { BrowserRouter } from 'react-router-dom'
import { createRoot } from 'react-dom/client'
import { MiningAtlas } from './MiningAtlas'
import './mining.css'

const container=document.getElementById('root')
if(container)createRoot(container).render(<BrowserRouter><MiningAtlas/></BrowserRouter>)
