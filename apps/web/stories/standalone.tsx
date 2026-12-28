import '@starter/ui/styles/index.css'
import { createRoot } from 'react-dom/client'
import { Lab } from './task-lab'

const root = document.getElementById('root')

if (root) {
  createRoot(root).render(<Lab initialDelay={200} showThemes />)
}
