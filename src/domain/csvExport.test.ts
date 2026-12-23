import { describe, expect, it } from 'vitest'
import { buildCategory, buildTransaction } from '../testing/factories'
import { de } from '../i18n/de'
import { en } from '../i18n/en'
import { buildTransactionsCsv } from './csvExport'

describe('buildTransactionsCsv', () => {
  it('erzeugt eine Excel-taugliche CSV mit Semikolon, Komma-Beträgen und BOM', () => {
    const food = buildCategory({ name: 'Lebensmittel' })
    const csv = buildTransactionsCsv(
      [
        buildTransaction({ date: '2026-12-02', amount: 12.5, categoryId: food.id, note: 'Markt "Bio"' }),
        buildTransaction({ date: '2026-12-01', amount: 2000, kind: 'income', original: { amount: 2500, currency: 'USD' } }),
      ],
      [food],
      'de',
      { columns: de.csvColumns, expense: de.common.expense, income: de.common.income },
    )
    expect(csv.startsWith('﻿')).toBe(true)
    expect(csv.slice(1).split('\n')).toEqual([
      '"Datum";"Typ";"Kategorie";"Betrag";"Notiz";"Währung";"Originalbetrag";"Originalwährung"',
      '"2026-12-01";"Einnahme";"";"2000,00";"";"EUR";"2500,00";"USD"',
      '"2026-12-02";"Ausgabe";"Lebensmittel";"12,50";"Markt ""Bio""";"EUR";"";""',
    ])
  })

  it('nutzt auf Englisch Kommas als Trennzeichen und Punkte in Beträgen', () => {
    const csv = buildTransactionsCsv([buildTransaction({ amount: 12.5, note: 'Tea' })], [], 'en', {
      columns: en.csvColumns,
      expense: en.common.expense,
      income: en.common.income,
    })
    expect(csv.split('\n')[1]).toBe('"2026-12-01","Expense","","12.50","Tea","EUR","",""')
  })
})
