import { describe, expect, it } from 'vitest'
import { isCardBillPayment } from './cardBill'

describe('isCardBillPayment', () => {
  it.each([
    ['Muster Bank', 'KREDITKARTENABRECHNUNG 12/2026'],
    ['Abrechnung Mastercard', ''],
    ['AMERICAN EXPRESS EUROPE S.A.', 'Lastschrift'],
    ['CHASE CREDIT CRD AUTOPAY', 'ACH_DEBIT'],
    ['Payment to Chase card ending in 0000', ''],
    ['CAPITAL ONE CRCARDPMT', ''],
    ['DISCOVER E-PAYMENT', ''],
    ['BARCLAYCARD', 'Direct Debit'],
    ['Viseca Payment Services SA', 'LSV'],
  ])('erkennt die Abbuchung "%s" (%s) im Kontoauszug', (note, details) =>
    expect(isCardBillPayment('expense', note, details, false)).toBe(true),
  )

  it.each([
    ['REWE Markt GmbH', 'Kartenzahlung'],
    ['Tesco', 'Card payment'],
    ['Buchladen', 'Bezahlt mit American Express'],
    ['Amexio GmbH', 'Rechnung'],
    ['Swisscard Jahresgebühr', ''],
    ['American Express Membership Fee', ''],
    ['Muster Bank', 'Kreditkartenzahlung Hotel'],
  ])('hält "%s" (%s) für eine echte Ausgabe', (note, details) => expect(isCardBillPayment('expense', note, details, false)).toBe(false))

  it.each(['Payment Thank You-Mobile', 'AUTOMATIC PAYMENT - THANK', 'CAPITAL ONE AUTOPAY PYMT', 'Ausgleich Kreditkarte'])(
    'erkennt den Eingang "%s" auf der Karte',
    (note) => expect(isCardBillPayment('income', note, '', false)).toBe(true),
  )

  it('hält mehrdeutige Eingänge nur im Kartenauszug für den Ausgleich der Karte', () => {
    expect(isCardBillPayment('income', 'PAYMENT RECEIVED', '', true)).toBe(true)
    expect(isCardBillPayment('income', 'Ihre Zahlung', '', true)).toBe(true)
    expect(isCardBillPayment('income', 'Payment received from client', '', false)).toBe(false)
  })

  it('hält Erstattungen auf der Karte für echte Eingänge', () =>
    expect(isCardBillPayment('income', 'REFUND MUSTER SHOP', '', true)).toBe(false))
})
