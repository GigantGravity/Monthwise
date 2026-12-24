import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './app/App'
import { enableLanTesting } from './app/lanTesting'
import { financeStore, synchronizeOnResume } from './data/store'
import { applyDocumentLanguage } from './i18n/language'
import { followSystemTheme } from './ui/theme'
import './index.css'

if (import.meta.env.DEV) enableLanTesting()
applyDocumentLanguage()
followSystemTheme()
registerSW({ immediate: true })
synchronizeOnResume(financeStore)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
