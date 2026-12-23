import { createMissingHeader, detectPositiveCharges, isBankHeader, readBankEntries } from './bankEntries'
import { isCardBillPayment } from './cardBill'
import { isCashWithdrawal } from './cashWithdrawal'
import { createCategorySuggester, normalizeForMatching } from './categorySuggestion'
import { CURRENCIES, DEFAULT_CURRENCY, type Currency, type Money } from './currency'
import { parseCsv } from './csvParser'
import { isPayPalActivityHeader, readPayPalEntries } from './payPalActivity'
import type { StatementEntry } from './statementValues'
import { getEnteredMoney } from './primaryCurrency'
import type { Category, EntryKind, Transaction } from './types'

export interface ImportCandidate {
  date: string
  kind: EntryKind
  amount: number
  currency: Currency
  note: string
  suggestedCategoryId: string | null
  /** false: Händler nicht erkannt, die Kategorie sollte geprüft werden */
  isSuggestionCertain: boolean
  /** Gleicher Umsatz ist schon gespeichert (z. B. bei erneutem Import desselben Zeitraums) */
  isDuplicate: boolean
  /** Abbuchung durch PayPal im Bankauszug: die Einzelheiten kommen aus dem PayPal-Import */
  isPayPalPayment: boolean
  /** Abhebung am Geldautomaten: Bargeld ist noch nicht ausgegeben, Barkäufe werden einzeln eingetragen */
  isCashWithdrawal: boolean
  /** Ausgleich der Kreditkarte: Ausgaben sind die einzelnen Käufe im Kartenauszug */
  isCardBillPayment: boolean
}

export type BankStatementError = 'notCsv' | 'missingColumns' | 'noEntries' | 'unsupportedCurrency'
/** Währung, die sich ändern lässt: weil sie in der Datei fehlt oder weil aus PayPal nur Umsätze in einer Währung kommen */
export interface CurrencyChoice {
  currency: Currency
  options: readonly Currency[]
  reason: 'missing' | 'payPal'
}

export type BankStatementResult =
  | {
      ok: true
      candidates: ImportCandidate[]
      /** Ausgaben stehen als positive Beträge in der Datei. null: Es gibt keinen Zweifel an der Richtung. */
      hasPositiveCharges: boolean | null
      /** null: Die Währung steht in der Datei */
      currencyChoice: CurrencyChoice | null
      unsupportedCurrencyCount: number
    }
  | { ok: false; error: BankStatementError }

const MAX_NOTE_LENGTH = 200

/** Damit beginnen PDF-Dateien und Excel-Dateien (neu und alt) */
const OTHER_FILE_STARTS = ['%PDF', 'PK\u0003\u0004', 'ÐÏ\u0011à']

const createDuplicateKey = (date: string, kind: EntryKind, { amount, currency }: Money, note: string) =>
  `${date}|${kind}|${amount.toFixed(2)}|${currency}|${normalizeForMatching(note)}`

/**
 * Liest einen Kontoauszug (CSV aus dem Online-Banking) oder die PayPal-Aktivitäten und bereitet die Umsätze für den Import vor.
 * `accountCurrency` gilt, wenn in der Datei keine Währung steht. `chosenPositiveCharges` übergeht die Erkennung der Vorzeichen.
 */
export function readBankStatement(
  csvText: string,
  categories: Category[],
  existingTransactions: Transaction[],
  accountCurrency: Currency = DEFAULT_CURRENCY,
  chosenPositiveCharges?: boolean,
): BankStatementResult {
  if (OTHER_FILE_STARTS.some((start) => csvText.startsWith(start))) return { ok: false, error: 'notCsv' }
  const rows = parseCsv(csvText)
  const headerIndex = rows.findIndex((row) => isPayPalActivityHeader(row) || isBankHeader(row))
  const headers = rows[headerIndex] ?? (rows.length > 0 ? createMissingHeader(rows) : null)
  if (!headers) return { ok: false, error: 'missingColumns' }

  const dataRows = rows.slice(headerIndex + 1)
  const isPayPalFile = isPayPalActivityHeader(headers)
  const { entries, unsupportedCurrencyCount, currencyChoice, hasPositiveCharges, isCardStatement } = isPayPalFile
    ? readPayPalFile(headers, dataRows, accountCurrency)
    : readBankFile(headers, dataRows, accountCurrency, chosenPositiveCharges)

  if (entries.length === 0) return { ok: false, error: unsupportedCurrencyCount > 0 ? 'unsupportedCurrency' : 'noEntries' }
  const candidates = createCandidates(entries, categories, existingTransactions, !isPayPalFile, isCardStatement)
  return {
    ok: true,
    candidates: candidates.sort((a, b) => b.date.localeCompare(a.date)),
    hasPositiveCharges,
    currencyChoice,
    unsupportedCurrencyCount,
  }
}

interface FileContent {
  entries: StatementEntry[]
  unsupportedCurrencyCount: number
  currencyChoice: CurrencyChoice | null
  hasPositiveCharges: boolean | null
  isCardStatement: boolean
}

/** Gibt es in der gewünschten Währung keine Umsätze, zählt die erste, in der es welche gibt */
function readPayPalFile(headers: string[], dataRows: string[][], accountCurrency: Currency): FileContent {
  const readings = CURRENCIES.map((currency) => ({ currency, entries: readPayPalEntries(headers, dataRows, currency) })).filter(
    (reading) => reading.entries.length > 0,
  )
  const { currency, entries } = readings.find((reading) => reading.currency === accountCurrency) ??
    readings[0] ?? { currency: accountCurrency, entries: [] }
  return {
    entries,
    unsupportedCurrencyCount: 0,
    currencyChoice: readings.length > 1 ? { currency, options: readings.map((reading) => reading.currency), reason: 'payPal' } : null,
    hasPositiveCharges: null,
    isCardStatement: false,
  }
}

function readBankFile(
  headers: string[],
  dataRows: string[][],
  accountCurrency: Currency,
  chosenPositiveCharges: boolean | undefined,
): FileContent {
  const detected = detectPositiveCharges(headers)
  const readWith = (isPositive: boolean) => readBankEntries(headers, dataRows, accountCurrency, isPositive)
  const asDetected = readWith(detected ?? false)
  // Fast jeder Auszug hat mehr Ausgaben als Einnahmen. Ist es umgekehrt, könnten die Vorzeichen vertauscht sein.
  const incomeCount = asDetected.entries.filter(({ signedAmount }) => signedAmount > 0).length
  const isDoubtful = detected !== null && incomeCount * 2 >= asDetected.entries.length
  const hasPositiveCharges = (isDoubtful ? chosenPositiveCharges : undefined) ?? detected ?? false
  const { entries, unsupportedCurrencyCount, isCurrencyMissing } =
    hasPositiveCharges === (detected ?? false) ? asDetected : readWith(hasPositiveCharges)
  return {
    entries,
    unsupportedCurrencyCount,
    currencyChoice: isCurrencyMissing ? { currency: accountCurrency, options: CURRENCIES, reason: 'missing' } : null,
    hasPositiveCharges: isDoubtful ? hasPositiveCharges : null,
    isCardStatement: hasPositiveCharges,
  }
}

function createCandidates(
  entries: StatementEntry[],
  categories: Category[],
  existingTransactions: Transaction[],
  isBankStatement: boolean,
  isCardStatement: boolean,
): ImportCandidate[] {
  const suggestCategory = createCategorySuggester(categories, existingTransactions)
  // Gezählt statt nur gemerkt: Zwei gleiche Käufe am selben Tag (z. B. zwei Fahrkarten) sind zwei Ausgaben
  const existingCounts = new Map<string, number>()
  for (const transaction of existingTransactions) {
    const key = createDuplicateKey(transaction.date, transaction.kind, getEnteredMoney(transaction), transaction.note)
    existingCounts.set(key, (existingCounts.get(key) ?? 0) + 1)
  }

  return entries.map(({ date, signedAmount, currency, note: fullNote, details }) => {
    const kind: EntryKind = signedAmount < 0 ? 'expense' : 'income'
    const amount = Math.abs(signedAmount)
    const note = fullNote.replace(/\s+/g, ' ').slice(0, MAX_NOTE_LENGTH)
    const duplicateKey = createDuplicateKey(date, kind, { amount, currency }, note)
    const remainingCount = existingCounts.get(duplicateKey) ?? 0
    const isDuplicate = remainingCount > 0
    if (isDuplicate) existingCounts.set(duplicateKey, remainingCount - 1)
    const suggestion = suggestCategory(kind, note, details)
    return {
      date,
      kind,
      amount,
      currency,
      note,
      suggestedCategoryId: suggestion.categoryId,
      isSuggestionCertain: suggestion.isCertain,
      isDuplicate,
      isPayPalPayment: isBankStatement && kind === 'expense' && normalizeForMatching(note).includes('paypal'),
      isCashWithdrawal: isBankStatement && kind === 'expense' && isCashWithdrawal(`${note} ${details}`),
      isCardBillPayment: isBankStatement && isCardBillPayment(kind, note, details, isCardStatement),
    }
  })
}
