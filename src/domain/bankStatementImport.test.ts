import { describe, expect, it } from 'vitest'
import { buildCategory, buildTransaction } from '../testing/factories'
import { parseBankDate, parseSignedAmount, readBankStatement, type BankStatementResult } from './bankStatementImport'

const groceries = buildCategory({ name: 'Lebensmittel' })
const other = buildCategory({ name: 'Sonstiges' })
const salary = buildCategory({ name: 'Gehalt', kind: 'income' })
const categories = [groceries, other, salary]

function expectCandidates(result: BankStatementResult) {
  if (!result.ok) throw new Error(result.message)
  return result.candidates.map(({ date, kind, amount, note }) => ({ date, kind, amount, note }))
}

describe('parseBankDate', () => {
  it.each([
    ['12.12.2026', '2026-12-12'],
    ['1.2.26', '2026-02-01'],
    ['2026-12-12', '2026-12-12'],
  ])('liest %s', (input, expected) => expect(parseBankDate(input)).toBe(expected))

  it('lehnt ungültige Werte ab', () => expect(parseBankDate('Umsatz')).toBeNull())
})

describe('parseSignedAmount', () => {
  it.each([
    ['-1.234,56', -1234.56],
    ['2.800,00', 2800],
    ['-12.5', -12.5],
    ['+1,234.50', 1234.5],
    ['-9,99 €', -9.99],
  ])('liest %s', (input, expected) => expect(parseSignedAmount(input)).toBe(expected))
})

describe('readBankStatement', () => {
  it('liest den Export der Volksbanken und Raiffeisenbanken', () => {
    const csv = [
      'Bezeichnung Auftragskonto;IBAN Auftragskonto;BIC Auftragskonto;Bankname Auftragskonto;Buchungstag;Valutadatum;Name Zahlungsbeteiligter;IBAN Zahlungsbeteiligter;BIC (SWIFT-Code) Zahlungsbeteiligter;Buchungstext;Verwendungszweck;Betrag;Waehrung;Saldo nach Buchung;Bemerkung;Gekennzeichneter Umsatz;Glaeubiger ID;Mandatsreferenz',
      'Girokonto;DE00123;GENODEF1XXX;Volksbank;10.12.2026;10.12.2026;REWE Markt GmbH;DE00999;;Kartenzahlung;REWE SAGT DANKE;-23,45;EUR;1.976,55;;;;',
      'Girokonto;DE00123;GENODEF1XXX;Volksbank;01.12.2026;01.12.2026;Beispiel GmbH;DE00888;;Lohn/Gehalt;Gehalt 12/2026;2.000,00;EUR;2.000,00;;;;',
    ].join('\n')
    const result = readBankStatement(csv, categories, [])
    expect(expectCandidates(result)).toEqual([
      { date: '2026-12-10', kind: 'expense', amount: 23.45, note: 'REWE Markt GmbH' },
      { date: '2026-12-01', kind: 'income', amount: 2000, note: 'Beispiel GmbH' },
    ])
    expect(result.ok && result.candidates.map((candidate) => candidate.suggestedCategoryId)).toEqual([groceries.id, salary.id])
  })

  it('überspringt den Vorspann der ING und nutzt "Betrag" statt "Saldo"', () => {
    const csv = [
      'Umsatzanzeige;Datei erstellt am: 12.12.2026 10:00',
      ';',
      'IBAN;DE00 1234',
      'Kontoname;Girokonto',
      'Zeitraum;01.12.2026 - 12.12.2026',
      '',
      'Buchung;Wertstellungsdatum;Auftraggeber/Empfänger;Buchungstext;Verwendungszweck;Saldo;Währung;Betrag;Währung',
      '05.12.2026;05.12.2026;Lidl sagt Danke;Lastschrift;Einkauf;1.500,00;EUR;-30,00;EUR',
    ].join('\n')
    expect(expectCandidates(readBankStatement(csv, categories, []))).toEqual([
      { date: '2026-12-05', kind: 'expense', amount: 30, note: 'Lidl sagt Danke' },
    ])
  })

  it('wählt bei der DKB Empfänger oder Zahlungspflichtige je nach Richtung', () => {
    const csv = [
      '"Girokonto";"DE00 1234"',
      '"Zeitraum:";"01.12.2026 - 12.12.2026"',
      '',
      '"Buchungsdatum";"Wertstellung";"Status";"Zahlungspflichtige*r";"Zahlungsempfänger*in";"Verwendungszweck";"Umsatztyp";"IBAN";"Betrag (€)"',
      '"03.12.26";"03.12.26";"Gebucht";"Max Mustermann";"Edeka Center";"Einkauf";"Ausgang";"DE00";"-12,30 €"',
      '"02.12.26";"02.12.26";"Gebucht";"Erika Musterfrau";"Max Mustermann";"Geld zurück";"Eingang";"DE00";"50,00 €"',
    ].join('\n')
    expect(expectCandidates(readBankStatement(csv, categories, [])).map((candidate) => candidate.note)).toEqual([
      'Edeka Center',
      'Erika Musterfrau',
    ])
  })

  it('liest den englischen Export von N26 mit Komma-Trennung', () => {
    const csv = [
      '"Booking Date","Value Date","Partner Name","Partner Iban",Type,"Payment Reference","Account Name","Amount (EUR)"',
      '"2026-12-08","2026-12-08","ALDI SUED",,Presentment,,"Main Account",-8.99',
    ].join('\n')
    expect(expectCandidates(readBankStatement(csv, categories, []))).toEqual([
      { date: '2026-12-08', kind: 'expense', amount: 8.99, note: 'ALDI SUED' },
    ])
  })

  it('markiert bereits vorhandene Umsätze und doppelte Zeilen als Duplikat', () => {
    const existing = buildTransaction({ date: '2026-12-10', kind: 'expense', amount: 23.45, note: 'REWE Markt GmbH' })
    const csv = [
      'Buchungstag;Name Zahlungsbeteiligter;Betrag',
      '10.12.2026;REWE Markt GmbH;-23,45',
      '11.12.2026;Bäckerei;-3,20',
      '11.12.2026;Bäckerei;-3,20',
    ].join('\n')
    const result = readBankStatement(csv, categories, [existing])
    expect(result.ok && result.candidates.map((candidate) => candidate.isDuplicate)).toEqual([false, true, true])
  })

  it('meldet Dateien ohne erkennbare Spalten', () => {
    const result = readBankStatement('Name;Telefon\nMax;123', categories, [])
    expect(result).toEqual({ ok: false, message: expect.stringContaining('keine Spalten für Datum und Betrag') })
  })
})
