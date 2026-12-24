import type { Currency } from '../../domain/currency'
import { getCurrentMonthKey, shiftMonth } from '../../domain/date'
import type { Category, FinanceData, Transaction } from '../../domain/types'
import { buildCategory, buildTransaction, buildUserSettings } from '../factories'

/**
 * Datensätze für die Testseite worst-case.html. Jeder extreme Wert ist erfunden, könnte aber so vorkommen
 * oder reizt eine Grenze aus supabase/schema.sql aus (Namen 40, Notizen 200 Zeichen).
 */
export const DATASETS = {
  demo: { label: 'Demo', create: createDemoData },
  worst: { label: 'Extrem', create: createWorstCaseData },
  empty: { label: 'Leer', create: createEmptyData },
  one: { label: 'Eins', create: createSingleEntryData },
  many: { label: '1200', create: createManyEntriesData },
}
export type DatasetName = keyof typeof DATASETS

const MONTH = getCurrentMonthKey()
const PREVIOUS_MONTH = shiftMonth(MONTH, -1)
const day = (dayOfMonth: number, month = MONTH) => `${month}-${String(dayOfMonth).padStart(2, '0')}`

const createSettings = (primaryCurrency: Currency) => [buildUserSettings({ primaryCurrency })]
const createData = (currency: Currency, categories: Category[], transactions: Transaction[]): FinanceData => ({
  categories: categories.map((category, sortOrder) => ({ ...category, sortOrder, budgetCurrency: currency })),
  transactions: transactions.map((transaction) => ({ ...transaction, currency })),
  savingsGoals: [],
  userSettings: createSettings(currency),
})

const DEMO_CATEGORIES = [
  buildCategory({ id: 'home', name: 'Wohnen', icon: 'home', color: '#1d4ed8' }),
  buildCategory({ id: 'food', name: 'Lebensmittel', icon: 'cart', color: '#16a34a', monthlyBudget: 400 }),
  buildCategory({ id: 'restaurant', name: 'Restaurant & Café', icon: 'restaurant', color: '#f97316', monthlyBudget: 120 }),
  buildCategory({ id: 'mobility', name: 'Mobilität', icon: 'car', color: '#0ea5e9' }),
  buildCategory({ id: 'leisure', name: 'Freizeit', icon: 'party', color: '#a78bfa' }),
  buildCategory({ id: 'salary', name: 'Gehalt', icon: 'briefcase', color: '#16a34a', kind: 'income' }),
]

function createDemoData(currency: Currency): FinanceData {
  return createData(currency, DEMO_CATEGORIES, [
    buildTransaction({ kind: 'income', categoryId: 'salary', amount: 2650, date: day(1), note: 'Gehalt' }),
    buildTransaction({ categoryId: 'home', amount: 890, date: day(1), note: 'Miete' }),
    buildTransaction({ categoryId: 'food', amount: 64.2, date: day(3), note: 'Wocheneinkauf' }),
    buildTransaction({ categoryId: 'food', amount: 48.75, date: day(9), note: 'Wochenmarkt' }),
    buildTransaction({ categoryId: 'restaurant', amount: 32.5, date: day(9), note: 'Pizza' }),
    buildTransaction({ categoryId: 'mobility', amount: 49, date: day(2), note: 'Monatskarte' }),
    buildTransaction({ categoryId: 'leisure', amount: 24, date: day(6), note: 'Kino' }),
    buildTransaction({ categoryId: 'home', amount: 1080, date: day(1, PREVIOUS_MONTH), note: 'Miete' }),
  ])
}

function createEmptyData(currency: Currency): FinanceData {
  return createData(currency, DEMO_CATEGORIES, [])
}

/** Alle Zähler stehen auf genau 1, das eine Budget ist überschritten */
function createSingleEntryData(currency: Currency): FinanceData {
  return createData(currency, DEMO_CATEGORIES, [buildTransaction({ categoryId: 'restaurant', amount: 120.01, date: day(1), note: '' })])
}

const WORST_CASE_CATEGORIES = [
  buildCategory({ id: 'house', name: 'Hauskauf, Notar & Grunderwerbsteuer 2026', icon: 'home', color: '#1d4ed8' }),
  buildCategory({
    id: 'insurance',
    name: 'KFZ-Haftpflichtversicherungsbeiträge',
    icon: 'shield',
    color: '#854d0e',
    monthlyBudget: 1200,
  }),
  buildCategory({ id: 'childcare', name: 'Kindertagesbetreuungseinrichtungsgebühr', icon: 'teddy', color: '#f472b6', monthlyBudget: 900 }),
  buildCategory({ id: 'short', name: 'J', icon: 'box', color: '#cbd5e1', monthlyBudget: 50 }),
  buildCategory({ id: 'emoji', name: '👩🏽‍💻 Büro & 🦊 Katze', icon: '🧑🏽‍🚀', color: '#a78bfa', monthlyBudget: 100 }),
  buildCategory({ id: 'vietnamese', name: 'Đặng Thị Ngọc Hân (Unterhalt)', icon: 'gift', color: '#dc2626', monthlyBudget: 350 }),
  buildCategory({ id: 'arabic', name: 'نور الهدى عبد الرحمن', icon: 'books', color: '#2dd4bf', monthlyBudget: 80 }),
  buildCategory({ id: 'markup', name: '**Fett** <b>&amp;</b>', icon: 'gear', color: '#84cc16', monthlyBudget: 20 }),
  buildCategory({ id: 'tiny', name: 'Pfand', icon: 'coin', color: '#fbbf24' }),
  buildCategory({ id: 'coffee', name: 'Kaffee', icon: 'coffee', color: '#c026d3' }),
  buildCategory({ id: 'income', name: 'Lohnfortzahlung & Sozialversicherungen', icon: 'cash', color: '#16a34a', kind: 'income' }),
]

/** Verwendungszweck, wie er im Kontoauszug steht, auf die erlaubten 200 Zeichen gekürzt */
const LONG_BANK_NOTE =
  'KARTENZAHLUNG//Supermarkt Musterstadt SAGT DANKE 45678901//MUSTERSTADT/DE 2026-12-03T18:22:41 KFN 0 VJ 1228 Folgelastschrift EREF+20261203182241-0001234567 MREF+M-2026-000123 CRED+DE98ZZZ09999999999 SVWZ+Danke'.slice(
    0,
    200,
  )

function createWorstCaseData(currency: Currency): FinanceData {
  const foreignCurrency: Currency = currency === 'CHF' ? 'EUR' : 'CHF'
  return createData(currency, WORST_CASE_CATEGORIES, [
    // Die ersten Zeilen sieht man zuerst, deshalb steckt in jeder ein anderer Fehlerfall
    buildTransaction({ categoryId: 'insurance', amount: 1849.37, date: day(24), note: LONG_BANK_NOTE }),
    buildTransaction({
      categoryId: 'house',
      amount: 485000,
      original: { amount: 512345.67, currency: foreignCurrency },
      date: day(24),
      note: 'Kaufpreis Reihenhaus',
    }),
    buildTransaction({ categoryId: 'short', amount: 0.01, date: day(24), note: 'K' }),
    buildTransaction({ categoryId: null, amount: 19.9, date: day(24), note: '' }),
    buildTransaction({ kind: 'income', categoryId: 'income', amount: 4218.37, date: day(23), note: '' }),
    buildTransaction({
      categoryId: 'emoji',
      amount: 1234.56,
      date: day(23),
      note: 'https://example.com/orders/9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f?ref=mail&filter=open',
    }),
    // Zwei gleiche Käufe am selben Tag sind erlaubt
    buildTransaction({ categoryId: 'coffee', amount: 3.8, date: day(22), note: 'Café' }),
    buildTransaction({ categoryId: 'coffee', amount: 3.8, date: day(22), note: 'Café' }),
    buildTransaction({ categoryId: 'vietnamese', amount: 349.99, date: day(21), note: 'Đặng Thị Ngọc Hân' }),
    buildTransaction({ categoryId: 'arabic', amount: 79.5, date: day(20), note: 'نور الهدى، شكرا (2)' }),
    buildTransaction({ categoryId: 'markup', amount: 47.11, date: day(19), note: '<script>alert(1)</script> **fett** &amp;' }),
    buildTransaction({ categoryId: 'childcare', amount: 812.5, date: day(18), note: 'Zeile eins\nZeile zwei' }),
    buildTransaction({ categoryId: 'tiny', amount: 0.25, date: day(17), note: '👩🏽‍💻👨‍👩‍👧‍👦' }),
    buildTransaction({ categoryId: 'house', amount: 31525, date: day(16), note: 'Grunderwerbsteuer' }),
    // Kleiner Vormonat: Der Vergleich wird dadurch riesig
    buildTransaction({ categoryId: 'coffee', amount: 812.4, date: day(1, PREVIOUS_MONTH) }),
  ])
}

/** Ein Monat mit rund 40 Buchungen am Tag, z. B. nach dem Import mehrerer Konten */
function createManyEntriesData(currency: Currency): FinanceData {
  const expenseCategories = DEMO_CATEGORIES.filter(({ kind }) => kind === 'expense')
  return createData(
    currency,
    DEMO_CATEGORIES,
    Array.from({ length: 1200 }, (_, index) =>
      buildTransaction({
        categoryId: expenseCategories[index % expenseCategories.length].id,
        amount: 1 + ((index * 737) % 9000) / 100,
        date: day(1 + (index % 28)),
        note: `Kartenzahlung ${index + 1}`,
      }),
    ),
  )
}
