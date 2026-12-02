import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import OrbitStudy from './OrbitStudy'

const root = document.getElementById('root')
if (root) createRoot(root).render(<StrictMode><OrbitStudy /></StrictMode>)
