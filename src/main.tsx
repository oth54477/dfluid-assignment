import './styles/global.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { rememberScrollOnLeave } from './lib/scrollRestoration'

const root = document.getElementById('root')
if (!root) throw new Error('#root element is missing')

rememberScrollOnLeave()

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
