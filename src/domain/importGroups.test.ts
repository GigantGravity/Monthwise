import { describe, expect, it } from 'vitest'
import type { ImportCandidate } from './bankStatementImport'
import { groupByMerchant } from './importGroups'

const buildCandidate = (overrides: Partial<ImportCandidate>): ImportCandidate => ({
  date: '2026-12-01',
  kind: 'expense',
  amount: 5,
  currency: 'EUR',
  note: 'Kiosk am Eck',
  suggestedCategoryId: 'other',
  isSuggestionCertain: false,
  isDuplicate: false,
  isPayPalPayment: false,
  isCashWithdrawal: false,
  isCardBillPayment: false,
  ...overrides,
})

const describeGroups = (groups: ReturnType<typeof groupByMerchant>['certain']) =>
  groups.map(({ items }) => ({ note: items[0].row.note, indexes: items.map(({ index }) => index) }))

describe('groupByMerchant', () => {
  it('fasst gleiche Händler trotz wechselnder Zusätze zusammen, die häufigsten zuerst', () => {
    const groups = groupByMerchant([
      buildCandidate({ note: 'Hofladen' }),
      buildCandidate({ note: 'Kiosk am Eck 4711' }),
      buildCandidate({ note: 'KIOSK AM ECK GmbH' }),
    ])
    expect(describeGroups(groups.uncertain)).toEqual([
      { note: 'Kiosk am Eck 4711', indexes: [1, 2] },
      { note: 'Hofladen', indexes: [0] },
    ])
  })

  it('trennt unsichere, sichere und abgewählte Umsätze', () => {
    const groups = groupByMerchant([
      buildCandidate({ note: 'Rewe', suggestedCategoryId: 'food', isSuggestionCertain: true }),
      buildCandidate({ note: 'Rewe', suggestedCategoryId: 'food', isSuggestionCertain: true, isDuplicate: true }),
      buildCandidate({ note: 'Kiosk' }),
      buildCandidate({ note: 'Kartenbank', isCardBillPayment: true }),
      buildCandidate({ note: 'Kartenbank', isCardBillPayment: true, kind: 'income' }),
    ])
    expect(describeGroups(groups.certain)).toEqual([{ note: 'Rewe', indexes: [0] }])
    expect(describeGroups(groups.uncertain)).toEqual([{ note: 'Kiosk', indexes: [2] }])
    expect(describeGroups(groups.skipped.duplicate)).toEqual([{ note: 'Rewe', indexes: [1] }])
    expect(describeGroups(groups.skipped.cardBill)).toEqual([{ note: 'Kartenbank', indexes: [3] }])
    expect(describeGroups(groups.skipped.cardCredit)).toEqual([{ note: 'Kartenbank', indexes: [4] }])
  })

  it('hält Einnahmen, Währungen und verschiedene Vorschläge desselben Händlers getrennt', () => {
    const groups = groupByMerchant([
      buildCandidate({}),
      buildCandidate({ kind: 'income' }),
      buildCandidate({ currency: 'USD' }),
      buildCandidate({ suggestedCategoryId: 'leisure' }),
    ])
    expect(groups.uncertain).toHaveLength(4)
  })
})
