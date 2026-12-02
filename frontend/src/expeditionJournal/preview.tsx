import { createRoot } from 'react-dom/client'
import Journal from './Journal'
const root = document.getElementById('root')
if (root) createRoot(root).render(<Journal />)
