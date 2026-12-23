import type { Language } from './language'
import type { Category, Transaction } from './types'

/** Excel erwartet je nach Ländereinstellung andere Trennzeichen */
const CSV_FORMATS: Record<Language, { separator: string; decimalSeparator: string }> = {
  de: { separator: ';', decimalSeparator: ',' },
  en: { separator: ',', decimalSeparator: '.' },
}
const UTF8_BYTE_ORDER_MARK = '﻿' // damit Excel Umlaute korrekt erkennt

const quoteCsvValue = (value: string) => `"${value.replace(/"/g, '""')}"`

export interface CsvLabels {
  columns: string[]
  expense: string
  income: string
}

export function buildTransactionsCsv(transactions: Transaction[], categories: Category[], language: Language, labels: CsvLabels): string {
  const { separator, decimalSeparator } = CSV_FORMATS[language]
  const formatAmount = (amount: number) => amount.toFixed(2).replace('.', decimalSeparator)
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]))
  const rows = [...transactions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((transaction) => [
      transaction.date,
      transaction.kind === 'expense' ? labels.expense : labels.income,
      categoryNames.get(transaction.categoryId ?? '') ?? '',
      formatAmount(transaction.amount),
      transaction.note,
      transaction.currency,
      transaction.original ? formatAmount(transaction.original.amount) : '',
      transaction.original?.currency ?? '',
    ])
  return UTF8_BYTE_ORDER_MARK + [labels.columns, ...rows].map((row) => row.map(quoteCsvValue).join(separator)).join('\n')
}
