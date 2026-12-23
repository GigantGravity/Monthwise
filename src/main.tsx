import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './app/App'
import { financeStore, synchronizeOnResume } from './data/store'
import { applyDocumentLanguage } from './i18n/language'
import './index.css'

applyDocumentLanguage()
registerSW({ immediate: true })
synchronizeOnResume(financeStore)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
