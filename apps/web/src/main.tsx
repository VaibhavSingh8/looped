import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'
import { warmOfflineChunks } from './lib/offline'
import './styles.css'

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// Production pages ship prerendered markup; adopting it (instead of replacing it) keeps the
// landing intro from replaying when React boots. The dev server serves an empty root.
if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
warmOfflineChunks()
