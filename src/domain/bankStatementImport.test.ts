import { describe, expect, it } from 'vitest'
import { buildCategory, buildTransaction } from '../testing/factories'
import { readBankStatement, type BankStatementResult } from './bankStatementImport'

const groceries = buildCategory({ name: 'Lebensmittel' })
const other = buildCategory({ name: 'Sonstiges' })
const salary = buildCategory({ name: 'Gehalt', kind: 'income' })
const categories = [groceries, other, salary]

function expectCandidates(result: BankStatementResult) {
  if (!result.ok) throw new Error(result.error)
  return result.candidates.map(({ date, kind, amount, note }) => ({ date, kind, amount, note }))
}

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

  it('markiert nur so viele gleiche Umsätze als Duplikat, wie schon gespeichert sind', () => {
    const existing = [
      buildTransaction({ date: '2026-12-10', kind: 'expense', amount: 23.45, note: 'REWE Markt GmbH' }),
      buildTransaction({ date: '2026-12-11', kind: 'expense', amount: 3.2, note: 'Bäckerei' }),
    ]
    const csv = [
      'Buchungstag;Name Zahlungsbeteiligter;Betrag',
      '10.12.2026;REWE Markt GmbH;-23,45',
      '11.12.2026;Bäckerei;-3,20',
      '11.12.2026;Bäckerei;-3,20',
    ].join('\n')
    const result = readBankStatement(csv, categories, existing)
    expect(result.ok && result.candidates.map((candidate) => candidate.isDuplicate)).toEqual([true, false, true])
  })

  it.each(['%PDF-1.7 …', 'PK\u0003\u0004…', 'ÐÏ\u0011à…'])('erkennt PDF- und Excel-Dateien', (content) => {
    expect(readBankStatement(content, categories, [])).toEqual({ ok: false, error: 'notCsv' })
  })

  it('fragt nur dann nach den Vorzeichen, wenn Einnahmen überwiegen', () => {
    const read = (...amounts: string[]) =>
      readBankStatement(['Datum;Name;Betrag', ...amounts.map((amount) => `01.12.2026;Laden;${amount}`)].join('\n'), categories, [])
    expect(read('-5,00', '-6,00', '2.000,00')).toMatchObject({ hasPositiveCharges: null })
    expect(read('5,00', '6,00', '-20,00')).toMatchObject({ hasPositiveCharges: false })
  })

  it('meldet Dateien ohne erkennbare Spalten', () => {
    const result = readBankStatement('Name;Telefon\nMax;123', categories, [])
    expect(result).toEqual({ ok: false, error: 'missingColumns' })
  })
})

describe('readBankStatement mit PayPal', () => {
  const payPalHeader =
    '"Datum","Uhrzeit","Zeitzone","Name","Typ","Status","Währung","Brutto","Gebühr","Netto","Absender E-Mail-Adresse","Empfänger E-Mail-Adresse","Transaktionscode","Lieferadresse","Adressstatus","Artikelbezeichnung","Artikelnummer","Betrag für Versandkosten","Versicherungsbetrag","Umsatzsteuer","Option 1 Name","Option 1 Wert","Option 2 Name","Option 2 Wert","Zugehöriger Transaktionscode","Rechnungsnummer","Zollnummer","Anzahl","Empfangsnummer","Guthaben","Adresszeile 1","Adresszusatz","Ort","Bundesland","PLZ","Land","Telefonnummer","Betreff","Hinweis","Ländervorwahl","Auswirkung auf Guthaben"'
  const payPalRow = (cells: {
    date: string
    name: string
    type: string
    currency?: string
    gross: string
    id: string
    related?: string
    item?: string
    impact: string
  }) =>
    [
      cells.date,
      '10:00:00',
      'CET',
      cells.name,
      cells.type,
      'Abgeschlossen',
      cells.currency ?? 'EUR',
      cells.gross,
      '0,00',
      cells.gross,
      '',
      '',
      cells.id,
      '',
      '',
      cells.item ?? '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      cells.related ?? '',
      '',
      '',
      '',
      '',
      '0,00',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      cells.impact,
    ]
      .map((cell) => `"${cell}"`)
      .join(',')

  it('übernimmt Käufe und überspringt Bankgutschriften und Vormerkungen', () => {
    const csv = [
      payPalHeader,
      payPalRow({
        date: '10.12.2026',
        name: 'Amazon EU S.a.r.l.',
        type: 'Handyzahlung',
        gross: '-49,99',
        id: 'A1',
        item: 'Kopfhörer',
        impact: 'Soll',
      }),
      payPalRow({
        date: '10.12.2026',
        name: '',
        type: 'Bankgutschrift auf PayPal-Konto',
        gross: '49,99',
        id: 'A2',
        related: 'A1',
        impact: 'Haben',
      }),
      payPalRow({ date: '09.12.2026', name: 'Lieferando.de', type: 'Allgemeine Autorisierung', gross: '-20,00', id: 'A3', impact: 'Memo' }),
      payPalRow({ date: '08.12.2026', name: 'Max Muster', type: 'Rückzahlung', gross: '15,00', id: 'A4', impact: 'Haben' }),
    ].join('\n')
    expect(expectCandidates(readBankStatement(csv, categories, []))).toEqual([
      { date: '2026-12-10', kind: 'expense', amount: 49.99, note: 'Amazon EU S.a.r.l.' },
      { date: '2026-12-08', kind: 'income', amount: 15, note: 'Max Muster' },
    ])
  })

  it('nimmt bei Fremdwährung den Euro-Betrag der Umrechnung mit dem Namen des Händlers', () => {
    const csv = [
      payPalHeader,
      payPalRow({ date: '05.12.2026', name: 'Steam', type: 'Express-Zahlung', currency: 'USD', gross: '-10,00', id: 'B1', impact: 'Soll' }),
      payPalRow({
        date: '05.12.2026',
        name: '',
        type: 'Allgemeine Währungsumrechnung',
        gross: '-9,30',
        id: 'B2',
        related: 'B1',
        impact: 'Soll',
      }),
      payPalRow({
        date: '05.12.2026',
        name: '',
        type: 'Allgemeine Währungsumrechnung',
        currency: 'USD',
        gross: '10,00',
        id: 'B3',
        related: 'B1',
        impact: 'Haben',
      }),
    ].join('\n')
    expect(expectCandidates(readBankStatement(csv, categories, []))).toEqual([
      { date: '2026-12-05', kind: 'expense', amount: 9.3, note: 'Steam' },
    ])
  })

  it('markiert PayPal-Abbuchungen im Bankauszug, damit sie nicht doppelt zählen', () => {
    const csv = [
      'Buchungstag;Name Zahlungsbeteiligter;Verwendungszweck;Betrag',
      '10.12.2026;PayPal Europe S.a.r.l. et Cie S.C.A;1234567890 PP.1234.PP . Amazon EU, Ihr Einkauf bei Amazon;-49,99',
      '09.12.2026;REWE Markt GmbH;Kartenzahlung;-12,00',
    ].join('\n')
    const result = readBankStatement(csv, categories, [])
    expect(result.ok && result.candidates.map((candidate) => candidate.isPayPalPayment)).toEqual([true, false])
  })

  it('markiert Bargeldabhebungen im Bankauszug, weil Barkäufe einzeln eingetragen werden', () => {
    const csv = [
      'Buchungstag;Name Zahlungsbeteiligter;Buchungstext;Verwendungszweck;Betrag',
      '12.12.2026;;Auszahlung GAA;GA NR00001234 BLZ12345678 0 12.12/10:31;-100,00',
      '11.12.2026;Max Mustermann;Bargeldeinzahlung;Bareinzahlung;50,00',
      '10.12.2026;REWE Markt GmbH;Kartenzahlung;REWE SAGT DANKE;-12,00',
    ].join('\n')
    const result = readBankStatement(csv, categories, [])
    expect(result.ok && result.candidates.map((candidate) => candidate.isCashWithdrawal)).toEqual([true, false, false])
  })

  it('liest auch den monatlichen PayPal-Kontoauszug (Spalte "Beschreibung" statt "Typ")', () => {
    const csv = [
      '\uFEFFDatum,"Uhrzeit","Zeitzone","Beschreibung","Währung","Brutto","Entgelt","Netto","Guthaben","Transaktionscode","Absender E-Mail-Adresse","Name","Name der Bank","Bankkonto","Versand- und Bearbeitungsgebühr","Umsatzsteuer","Rechnungsnummer","Zugehöriger Transaktionscode"',
      '"10.12.2026","14:03:11","Europe/Berlin","Handyzahlung","EUR","-49,99","0,00","-49,99","0,00","A1","","Amazon EU S.a.r.l.","","","0,00","0,00","",""',
      '"10.12.2026","14:03:11","Europe/Berlin","Bankgutschrift auf PayPal-Konto","EUR","49,99","0,00","49,99","49,99","A2","","","","","0,00","0,00","","A1"',
    ].join('\n')
    expect(expectCandidates(readBankStatement(csv, categories, []))).toEqual([
      { date: '2026-12-10', kind: 'expense', amount: 49.99, note: 'Amazon EU S.a.r.l.' },
    ])
  })
})

describe('PayPal auf Englisch', () => {
  it.each([
    ['USD', '2026-03-04'],
    ['GBP', '2026-04-03'],
  ] as const)('liest das Datum bei einem Konto in %s richtig', (currency, date) => {
    const csv = [
      '"Date","Time","TimeZone","Name","Type","Status","Currency","Gross","Fee","Net","Transaction ID","Reference Txn ID","Balance Impact"',
      `"03/04/2026","10:00:00","GMT","Steam","Express Checkout Payment","Completed","${currency}","-9.99","0.00","-9.99","A1","","Debit"`,
      `"03/04/2026","10:00:00","GMT","","Bank Deposit to PP Account","Completed","${currency}","9.99","0.00","9.99","A2","A1","Credit"`,
    ].join('\n')
    const result = readBankStatement(csv, categories, [], currency)
    expect(expectCandidates(result)).toEqual([{ date, kind: 'expense', amount: 9.99, note: 'Steam' }])
  })
})

describe('Währung des Kontos', () => {
  const csv = 'Datum;Name;Betrag\n01.12.2026;Coffee Shop;-5,00'

  it('erkennt schon importierte Umsätze am Originalbetrag wieder', () => {
    const imported = buildTransaction({ amount: 4.17, note: 'Coffee Shop', original: { amount: 5, currency: 'USD' } })
    expect(readBankStatement(csv, categories, [imported], 'USD')).toMatchObject({ candidates: [{ isDuplicate: true }] })
  })

  it('hält gleiche Beträge in verschiedenen Währungen nicht für denselben Umsatz', () => {
    const inEuros = buildTransaction({ amount: 5, note: 'Coffee Shop' })
    expect(readBankStatement(csv, categories, [inEuros], 'USD')).toMatchObject({ candidates: [{ isDuplicate: false }] })
  })

  it('übernimmt aus PayPal nur Umsätze in der Kontowährung', () => {
    const payPalCsv = [
      'Datum,Name,Typ,Währung,Brutto,Transaktionscode',
      '01.12.2026,Shop A,Zahlung,USD,"-10,00",A1',
      '01.12.2026,Shop B,Zahlung,EUR,"-20,00",B1',
    ].join('\n')
    const result = readBankStatement(payPalCsv, categories, [], 'USD')
    expect(result).toMatchObject({ currencyChoice: { currency: 'USD', options: ['EUR', 'USD'], reason: 'payPal' } })
    expect(expectCandidates(result).map(({ note, amount }) => ({ note, amount }))).toEqual([{ note: 'Shop A', amount: 10 }])
  })

  it('ist nur wählbar, wenn sie in der Datei fehlt', () => {
    expect(readBankStatement(csv, categories, [], 'USD')).toMatchObject({ currencyChoice: { currency: 'USD', reason: 'missing' } })
    const withCurrency = 'Datum;Name;Betrag;Währung\n01.12.2026;Coffee Shop;-5,00;USD'
    expect(readBankStatement(withCurrency, categories, [], 'EUR')).toMatchObject({
      currencyChoice: null,
      candidates: [{ currency: 'USD' }],
    })
  })

  it('liest ein Datum mit Schrägstrich nach der Währung in der Datei', () => {
    const withCurrency = 'Date,Name,Amount,Currency\n03/04/2026,Coffee Shop,-5.00,USD'
    expect(readBankStatement(withCurrency, categories, [], 'EUR')).toMatchObject({ candidates: [{ date: '2026-03-04' }] })
  })

  it('nimmt aus PayPal eine andere Währung, wenn es in der gewünschten keine Umsätze gibt', () => {
    const payPalCsv = 'Datum,Name,Typ,Währung,Brutto,Transaktionscode\n01.12.2026,Shop A,Zahlung,USD,"-10,00",A1'
    expect(readBankStatement(payPalCsv, categories, [], 'EUR')).toMatchObject({
      currencyChoice: null,
      candidates: [{ note: 'Shop A', currency: 'USD' }],
    })
  })
})
