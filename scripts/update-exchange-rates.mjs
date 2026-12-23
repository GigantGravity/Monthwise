// Holt die Referenzkurse der Europäischen Zentralbank und schreibt sie nach src/data/exchangeRates.json.
// Die App liefert die Kurse selbst aus und fragt zur Laufzeit keinen fremden Dienst an.
// Aufruf: npm run rates (läuft vor jedem Veröffentlichen, siehe .github/workflows/ci.yml)
import { writeFile } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'

const CURRENCIES = ['USD', 'GBP', 'CHF']
const START_DATE = '2015-01-01'
const SOURCE_URL = `https://data-api.ecb.europa.eu/service/data/EXR/D.${CURRENCIES.join('+')}.EUR.SP00.A?format=csvdata&detail=dataonly&startPeriod=${START_DATE}`
const OUTPUT_FILE = new URL('../src/data/exchangeRates.json', import.meta.url)
const MAX_ATTEMPTS = 3
const RETRY_DELAY_MS = 5_000
const REQUEST_TIMEOUT_MS = 30_000

async function downloadCsv() {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(SOURCE_URL, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
      if (!response.ok) throw new Error(`EZB antwortet mit Status ${response.status}`)
      return await response.text()
    } catch (error) {
      if (attempt === MAX_ATTEMPTS) throw error
      await sleep(RETRY_DELAY_MS)
    }
  }
}

function parseRates(csv) {
  const [header, ...lines] = csv.trim().split(/\r?\n/)
  const columns = header.split(',')
  const [currencyIndex, dateIndex, valueIndex] = ['CURRENCY', 'TIME_PERIOD', 'OBS_VALUE'].map((name) => columns.indexOf(name))
  const ratesByDate = new Map()
  for (const line of lines) {
    const cells = line.split(',')
    const rate = Number(cells[valueIndex])
    if (!(rate > 0)) continue // Feiertage können ohne Wert geliefert werden
    ratesByDate.set(cells[dateIndex], { ...ratesByDate.get(cells[dateIndex]), [cells[currencyIndex]]: rate })
  }
  // Nur Tage, an denen es für alle Währungen einen Kurs gibt
  const dates = [...ratesByDate.keys()].filter((date) => CURRENCIES.every((currency) => ratesByDate.get(date)[currency])).sort()
  return { dates, ...Object.fromEntries(CURRENCIES.map((currency) => [currency, dates.map((date) => ratesByDate.get(date)[currency])])) }
}

const rates = parseRates(await downloadCsv())
const businessDaysPerYear = 250
const expectedDays = ((Date.now() - Date.parse(START_DATE)) / (365.25 * 24 * 60 * 60 * 1000)) * businessDaysPerYear
if (rates.dates.length < expectedDays) throw new Error(`Kursdaten unvollständig: nur ${rates.dates.length} Tage`)

// Eine Zeile je Liste, damit die Datei klein und trotzdem lesbar bleibt
const lists = Object.entries(rates).map(([name, values]) => `  ${JSON.stringify(name)}: ${JSON.stringify(values)}`)
await writeFile(OUTPUT_FILE, `{\n${lists.join(',\n')}\n}\n`)
console.log(`✓ ${rates.dates.length} Tage bis ${rates.dates.at(-1)}`)
