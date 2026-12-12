import { describe, expect, it } from 'vitest'
import { buildCategory, buildTransaction } from '../testing/factories'
import { buildTransactionsCsv } from './csvExport'

describe('buildTransactionsCsv', () => {
  it('erzeugt eine Excel-taugliche CSV mit Semikolon, Komma-Beträgen und BOM', () => {
    const food = buildCategory({ name: 'Lebensmittel' })
    const csv = buildTransactionsCsv(
      [
        buildTransaction({ date: '2026-12-02', amount: 12.5, categoryId: food.id, note: 'Markt "Bio"' }),
        buildTransaction({ date: '2026-12-01', amount: 2000, kind: 'income', note: '' }),
      ],
      [food],
    )
    expect(csv.startsWith('﻿')).toBe(true)
    expect(csv.slice(1).split('\n')).toEqual([
      '"Datum";"Typ";"Kategorie";"Betrag";"Notiz"',
      '"2026-12-01";"Einnahme";"";"2000,00";""',
      '"2026-12-02";"Ausgabe";"Lebensmittel";"12,50";"Markt ""Bio"""',
    ])
  })
})
