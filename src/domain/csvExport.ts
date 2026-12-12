import type { Category, Transaction } from './types'

const CSV_SEPARATOR = ';' // Excel mit deutscher Ländereinstellung erwartet Semikolon
const UTF8_BYTE_ORDER_MARK = '﻿' // damit Excel Umlaute korrekt erkennt

const quoteCsvValue = (value: string) => `"${value.replace(/"/g, '""')}"`

export function buildTransactionsCsv(transactions: Transaction[], categories: Category[]): string {
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]))
  const header = ['Datum', 'Typ', 'Kategorie', 'Betrag', 'Notiz']
  const rows = [...transactions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((transaction) => [
      transaction.date,
      transaction.kind === 'expense' ? 'Ausgabe' : 'Einnahme',
      categoryNames.get(transaction.categoryId ?? '') ?? '',
      transaction.amount.toFixed(2).replace('.', ','),
      transaction.note,
    ])
  return UTF8_BYTE_ORDER_MARK + [header, ...rows].map((row) => row.map(quoteCsvValue).join(CSV_SEPARATOR)).join('\n')
}
