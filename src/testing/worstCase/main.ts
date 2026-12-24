import { LOCAL_CACHE_ID } from '../../data/financeStore'
import { isCurrency } from '../../domain/currency'
import type { FinanceData } from '../../domain/types'
import { DATASETS, type DatasetName } from './data'

/**
 * Testseite nur für den Entwicklungsserver (worst-case.html): die echte App mit wählbaren Testdaten.
 * ?data=demo|worst|empty|one|many, dazu wahlweise &currency=CHF, &theme=dark und &bar=off.
 */
const parameters = new URLSearchParams(window.location.search)
const isDatasetName = (name: string | null): name is DatasetName => name !== null && Object.hasOwn(DATASETS, name)

const requestedDataset = parameters.get('data')
const datasetName = isDatasetName(requestedDataset) ? requestedDataset : 'worst'
const requestedCurrency = parameters.get('currency') ?? ''
const currency = isCurrency(requestedCurrency) ? requestedCurrency : 'EUR'

/** Ersetzt localStorage, damit die Testdaten nie die eigenen Einträge überschreiben */
function replaceLocalStorage(data: FinanceData) {
  const values = new Map<string, string>([
    ['monthwise:use-without-account', 'true'],
    ['monthwise:theme', parameters.get('theme') ?? 'system'],
    [`monthwise:data:${LOCAL_CACHE_ID}`, JSON.stringify(data)],
  ])
  const storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  }
  Object.defineProperty(window, 'localStorage', { value: storage })
}

function createSwitch() {
  const bar = document.createElement('nav')
  bar.setAttribute('aria-label', 'Testdaten')
  bar.style.cssText =
    'position:fixed;bottom:104px;left:50%;transform:translateX(-50%);z-index:60;display:flex;padding:2px;border-radius:9px;background:#d4d4d8;font:500 12px system-ui;white-space:nowrap'
  for (const [name, { label }] of Object.entries(DATASETS)) {
    const link = document.createElement('a')
    const target = new URLSearchParams(parameters)
    target.set('data', name)
    link.href = `?${target}`
    link.textContent = label
    link.style.cssText = `padding:7px 10px;border-radius:7px;color:#18181b;${name === datasetName ? 'background:#fff' : ''}`
    if (name === datasetName) link.setAttribute('aria-current', 'page')
    bar.append(link)
  }
  return bar
}

replaceLocalStorage(DATASETS[datasetName].create(currency))
// Übernimmt sonst das Skript in index.html
const isDark = parameters.get('theme') === 'dark' || (!parameters.has('theme') && matchMedia('(prefers-color-scheme: dark)').matches)
document.documentElement.classList.toggle('dark', isDark)
if (parameters.get('bar') !== 'off') document.body.append(createSwitch())
// Erst jetzt laden: Die App liest den Speicher schon beim Laden ihrer Module
await import('../../main')
