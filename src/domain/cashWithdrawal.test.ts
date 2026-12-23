import { describe, expect, it } from 'vitest'
import { isCashWithdrawal } from './cashWithdrawal'

describe('isCashWithdrawal', () => {
  it.each([
    'Auszahlung GAA',
    'GA NR00001234 BLZ12345678 0 14.12/10:31',
    'Bargeldauszahlung',
    'BARGELDAUSZAHLUNG Sparkasse',
    'Auszahlung Geldautomat',
    'Geldautomaten Volksbank',
    'Barauszahlung',
    'Cash Withdrawal',
    'ATM Berlin',
    'CASHPOINT LONDON',
    'Cash machine withdrawal',
    'Bezug Bancomat Bern',
    'Postomat Zürich',
  ])('erkennt "%s" als Bargeldabhebung', (text) => expect(isCashWithdrawal(text)).toBe(true))

  it.each(['REWE Markt GmbH', 'Kartenzahlung', 'Gaarden Apotheke', 'Atmosphäre Bar', 'Sagaa GmbH', 'Lastschrift Stadtwerke'])(
    'hält "%s" nicht für eine Bargeldabhebung',
    (text) => expect(isCashWithdrawal(text)).toBe(false),
  )
})
