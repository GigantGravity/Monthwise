import type { EntryKind } from './types'

/**
 * Erkennt die Abrechnung einer Kreditkarte. Sie steht in zwei Dateien: als Abbuchung im Kontoauszug und als Eingang im
 * Kartenauszug. Beides ist nur der Ausgleich der Karte, die eigentlichen Ausgaben sind die einzelnen Käufe.
 */
const BILL_PATTERN =
  /karten-?\s?(abrechnung|rechnung|ausgleich)|ausgleich kreditkarte|(visa|mastercard) abrechnung|abrechnung (visa|mastercard|kreditkarte)|credit crd|crcardpmt|ccpymt|citi card online|discover e-?payment|payment to .*card ending/i

/** Kartenanbieter als Empfänger einer Abbuchung */
const ISSUER_PATTERN =
  /(^|[^\p{L}])(credit ?card|american express|amex|barclaycard|applecard|swisscard|viseca|corn[eè]r ?card|advanzia)(?!\p{L})/iu

/** Jahresgebühren und Zinsen sind echte Ausgaben, Reisen bucht man direkt bei American Express */
const REAL_EXPENSE_PATTERN = /gebühr|gebuehr|zins|(^|[^\p{L}])(fees?|interest|surcharge|travel)(?!\p{L})/iu

const CARD_CREDIT_PATTERN = /payment.{0,20}thank|autopay|automatic payment|mobile pymt|karten-?\s?ausgleich|ausgleich kreditkarte/i

/** Auf einem Girokonto könnten das echte Einnahmen sein, deshalb zählen sie nur im Kartenauszug */
const CARD_STATEMENT_CREDIT_PATTERN = /payment received|(ihre|deine) zahlung|zahlung.*erhalten|einzahlung/i

export function isCardBillPayment(kind: EntryKind, note: string, details: string, isCardStatement: boolean): boolean {
  const text = `${note} ${details}`.replace(/\s+/g, ' ')
  if (kind === 'income') return CARD_CREDIT_PATTERN.test(text) || (isCardStatement && CARD_STATEMENT_CREDIT_PATTERN.test(text))
  if (REAL_EXPENSE_PATTERN.test(note)) return false
  // Anbieter nur im Namen suchen: Im Verwendungszweck steht oft bloß, womit bezahlt wurde
  return BILL_PATTERN.test(text) || ISSUER_PATTERN.test(note)
}
