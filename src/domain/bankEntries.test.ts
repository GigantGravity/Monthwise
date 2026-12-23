import { describe, expect, it } from 'vitest'
import { buildTransaction } from '../testing/factories'
import { readBankStatement, type BankStatementResult } from './bankStatementImport'
import type { Currency } from './currency'

/** Kurzform je Umsatz: "2026-12-31 -12.5 GBP Tesco" */
function summarize(result: BankStatementResult) {
  if (!result.ok) return result.error
  return result.candidates.map(
    ({ date, kind, amount, currency, note }) => `${date} ${kind === 'expense' ? -amount : amount} ${currency} ${note}`,
  )
}

const read = (lines: string[], currency: Currency = 'EUR', hasPositiveCharges?: boolean) =>
  readBankStatement(lines.join('\n'), [], [], currency, hasPositiveCharges)

describe('Kontoauszüge aus Großbritannien', () => {
  it('Monzo: nutzt "Amount" mit der Währung aus der Datei statt "Money Out" und "Local amount"', () => {
    const result = read([
      'Transaction ID,Date,Time,Type,Name,Emoji,Category,Amount,Currency,Local amount,Local currency,Notes and #tags,Address,Receipt,Description,Category split,Money Out,Money In',
      'tx_1,03/04/2026,10:15:00,Card payment,Tesco,,Groceries,-12.50,GBP,-14.60,EUR,,,,TESCO STORES 1234,,-12.50,',
    ])
    expect(summarize(result)).toEqual(['2026-04-03 -12.5 GBP Tesco'])
  })

  it('Lloyds und Halifax: getrennte Spalten für Belastung und Gutschrift', () => {
    const result = read(
      [
        'Transaction Date,Transaction Type,Sort Code,Account Number,Transaction Description,Debit Amount,Credit Amount,Balance',
        "02/12/2026,DEB,'00-00-00,12345678,SAINSBURYS,23.40,,976.60",
        "01/12/2026,BGC,'00-00-00,12345678,EXAMPLE LTD,,1000.00,1000.00",
      ],
      'GBP',
    )
    expect(summarize(result)).toEqual(['2026-12-02 -23.4 GBP SAINSBURYS', '2026-12-01 1000 GBP EXAMPLE LTD'])
    expect(result).toMatchObject({ hasPositiveCharges: null })
  })

  it('Nationwide: Vorspann, Monatsnamen und Pfundzeichen in den Beträgen', () => {
    const result = read([
      '"Account Name:","FlexAccount ****12345"',
      '"Account Balance:","£1,234.56"',
      '',
      '"Date","Transaction type","Description","Paid out","Paid in","Balance"',
      '"31 Dec 2026","Visa purchase","WAITROSE","£1,045.20","","£1,234.56"',
    ])
    expect(summarize(result)).toEqual(['2026-12-31 -1045.2 GBP WAITROSE'])
  })

  it('Starling: Währung steht im Spaltennamen', () => {
    const result = read([
      'Date,Counter Party,Reference,Type,Amount (GBP),Balance (GBP),Spending Category,Notes',
      '14/12/2026,Greggs,GREGGS LONDON,CONTACTLESS,-3.20,96.80,EATING_OUT,',
    ])
    expect(summarize(result)).toEqual(['2026-12-14 -3.2 GBP Greggs'])
  })

  it('Datei ohne Kopfzeile (HSBC)', () => {
    const result = read(['31/12/2026,TESCO STORES 1234 LONDON,-12.50', '30/12/2026,EXAMPLE LTD SALARY,"2,100.00"'], 'GBP')
    expect(summarize(result)).toEqual(['2026-12-31 -12.5 GBP TESCO STORES 1234 LONDON', '2026-12-30 2100 GBP EXAMPLE LTD SALARY'])
  })
})

describe('Kontoauszüge aus den USA', () => {
  it('Chase: Datum mit dem Monat zuerst, auch wenn es mehrdeutig ist und das Konto auf Euro steht', () => {
    const creditCard = read([
      'Transaction Date,Post Date,Description,Category,Type,Amount,Memo',
      '03/04/2026,03/05/2026,WALMART,Groceries,Sale,-23.45,',
    ])
    expect(summarize(creditCard)).toEqual(['2026-03-04 -23.45 EUR WALMART'])

    const checking = read(
      [
        'Details,Posting Date,Description,Amount,Type,Balance,Check or Slip #',
        'DEBIT,03/04/2026,"VERIZON, WIRELESS",-80.00,ACH_DEBIT,920.00,,',
      ],
      'USD',
    )
    expect(summarize(checking)).toEqual(['2026-03-04 -80 USD VERIZON, WIRELESS'])
  })

  it('Capital One: getrennte Spalten für Belastung und Gutschrift', () => {
    const result = read(
      [
        'Transaction Date,Posted Date,Card No.,Description,Category,Debit,Credit',
        '2026-12-02,2026-12-03,1234,TARGET,Merchandise,40.10,',
        '2026-12-01,2026-12-01,1234,PAYMENT,Payment,,200.00',
      ],
      'USD',
    )
    expect(summarize(result)).toEqual(['2026-12-02 -40.1 USD TARGET', '2026-12-01 200 USD PAYMENT'])
  })

  it('Bank of America: überspringt die Zusammenfassung am Anfang', () => {
    const result = read(
      [
        'Description,,Summary Amt.',
        'Beginning balance as of 12/01/2026,,"1,000.00"',
        '',
        'Date,Description,Amount,Running Bal.',
        '12/01/2026,Beginning balance as of 12/01/2026,,"1,000.00"',
        '12/05/2026,"KROGER 123","-1,020.00","-20.00"',
      ],
      'USD',
    )
    expect(summarize(result)).toEqual(['2026-12-05 -1020 USD KROGER 123'])
  })

  it('Datei ohne Kopfzeile (Wells Fargo)', () => {
    const result = read(['"12/15/2026","-12.00","*","","COSTCO WHSE"', '"12/14/2026","-8.50","*","","SHELL OIL"'], 'USD')
    expect(summarize(result)).toEqual(['2026-12-15 -12 USD COSTCO WHSE', '2026-12-14 -8.5 USD SHELL OIL'])
  })

  it('American Express und Discover: positive Beträge sind Ausgaben', () => {
    const amex = read(['Date,Description,Card Member,Account #,Amount', '12/15/2026,WHOLE FOODS,J DOE,-1001,84.23'], 'USD')
    const discover = read(
      ['Trans. Date,Post Date,Description,Amount,Category', '12/15/2026,12/16/2026,PAYMENT,-500.00,Payments and Credits'],
      'USD',
    )
    expect(summarize(amex)).toEqual(['2026-12-15 -84.23 USD WHOLE FOODS'])
    expect(summarize(discover)).toEqual(['2026-12-15 500 USD PAYMENT'])
    // Richtig erkannt und überwiegend Ausgaben: Der Schalter für die Vorzeichen entfällt
    expect(amex).toMatchObject({ hasPositiveCharges: null })
    expect(discover).toMatchObject({ hasPositiveCharges: true })
  })

  it('lässt sich umschalten, wenn die Datei nichts über positive Ausgaben verrät', () => {
    const lines = ['Date,Description,Amount', '12/15/2026,WHOLE FOODS,84.23']
    expect(summarize(read(lines, 'USD'))).toEqual(['2026-12-15 84.23 USD WHOLE FOODS'])
    expect(summarize(read(lines, 'USD', true))).toEqual(['2026-12-15 -84.23 USD WHOLE FOODS'])
  })
})

describe('Kontoauszüge aus der Schweiz', () => {
  it('UBS: nutzt die Valuta, solange das Buchungsdatum fehlt', () => {
    const result = read([
      'Kontonummer:;0000 00000000.00;',
      '',
      'Abschlussdatum;Abschlusszeit;Buchungsdatum;Valutadatum;Währung;Belastung;Gutschrift;Einzelbetrag;Saldo;Transaktions-Nr.;Beschreibung1;Beschreibung2;Beschreibung3;Fussnoten;',
      "2026-12-20;17:10:46;;2026-12-20;CHF;-1'240.55;;;1840.55;T1;Muster AG;Zahlung;;;",
      '2026-12-19;;2026-12-19;2026-12-19;CHF;;150.00;;600.00;T2;Beispiel GmbH;Gutschrift;;;',
    ])
    expect(summarize(result)).toEqual(['2026-12-20 -1240.55 CHF Muster AG', '2026-12-19 150 CHF Beispiel GmbH'])
  })

  it('UBS auf Englisch: nimmt die Beschreibung der Buchung statt des Kontonamens', () => {
    const result = read([
      'Ccy.;Description;Trade date;Booking date;Value date;Description 1;Description 2;Individual amount;Debit;Credit;Balance',
      'CHF;Personal Account;30.06.26;30.06.26;30.06.26;Muster AG;Rechnung;;1145.00;;7854.90',
    ])
    expect(summarize(result)).toEqual(['2026-06-30 -1145 CHF Muster AG'])
  })

  it('Kreditkarte mit Betrag in Originalwährung: Belastung und Gutschrift haben Vorrang', () => {
    const result = read([
      'Einkaufsdatum;Buchungstext;Betrag;Originalwährung;Währung;Belastung;Gutschrift;Buchung',
      '13.11.2026;Muster Shop;200.00;EUR;CHF;189.00;;15.11.2026',
      '10.11.2026;Rückerstattung;40.00;CHF;CHF;;40.00;12.11.2026',
    ])
    expect(summarize(result)).toEqual(['2026-11-15 -189 CHF Muster Shop', '2026-11-12 40 CHF Rückerstattung'])
    expect(result).toMatchObject({ hasPositiveCharges: null })
  })

  it('PostFinance: Währung im Spaltennamen, Vorspann und Hinweis am Ende', () => {
    const result = read([
      'Von-Datum:;01.12.2026;;;;;',
      'Währung:;CHF;;;;;',
      'Datum;Bewegungstyp;Avisierungstext;Gutschrift in CHF;Lastschrift in CHF;Label;Kategorie',
      '15.12.2026;Kontoauszug;Miete Dezember;;-1450;;Wohnen',
      '05.12.2026;Kontoauszug;Lohn;5200.75;;;Einkommen',
      'Disclaimer:;;;;;;',
    ])
    expect(summarize(result)).toEqual(['2026-12-15 -1450 CHF Miete Dezember', '2026-12-05 5200.75 CHF Lohn'])
  })

  it('ZKB: Detailzeilen ohne Datum gehören zur Buchung darüber', () => {
    const result = read([
      '"Datum";"Buchungstext";"Whg";"Betrag Detail";"ZKB-Referenz";"Referenznummer";"Belastung CHF";"Gutschrift CHF";"Valuta";"Saldo CHF"',
      '"11.12.2026";"Lastschrift: Versicherung";"";"";"R1";"";"1\'023.00";"";"10.12.2026";"5000.00"',
      '"";"Versicherung Muster";"CHF";"1023.00";"";"";"";"";"";""',
    ])
    expect(summarize(result)).toEqual(['2026-12-11 -1023 CHF Lastschrift: Versicherung'])
  })

  it('Raiffeisen: Zeitstempel und "Credit/Debit Amount"', () => {
    const result = read(
      [
        'IBAN;Booked At;Text;Details;Credit/Debit Amount;Balance;Valuta Date',
        'CH00;2026-12-02 00:00:00.0;Einkauf Volg;;-45.10;2078.76;2026-12-02 00:00:00.0',
        ';;Musterstrasse 1;;;;',
      ],
      'CHF',
    )
    expect(summarize(result)).toEqual(['2026-12-02 -45.1 CHF Einkauf Volg'])
  })

  it('Swisscard: positive Beträge sind Ausgaben, vorgemerkte Umsätze fehlen', () => {
    const result = read([
      'Transaktionsdatum,Beschreibung,Kartennummer,Währung,Betrag,Debit/Kredit,Status,Kategorie',
      '16.12.2026,MUSTER SHOP,XXXX 0001,CHF,23.70,Belastung,Verbucht,SHOPPING',
      '15.12.2026,RUECKVERGUETUNG,XXXX 0001,CHF,-12.00,Gutschrift,Verbucht,SHOPPING',
      '17.12.2026,RESTAURANT,XXXX 0001,CHF,56.00,Belastung,Pendent,RESTAURANT',
    ])
    expect(summarize(result)).toEqual(['2026-12-16 -23.7 CHF MUSTER SHOP', '2026-12-15 12 CHF RUECKVERGUETUNG'])
  })
})

describe('Revolut und Wise', () => {
  const revolutHeader = 'Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance'

  it('Revolut: rechnet Gebühren ein und lässt offene und zurückgebuchte Umsätze weg', () => {
    const result = read([
      revolutHeader,
      'CARD_PAYMENT,Current,2026-12-01 09:00:00,2026-12-02 10:00:00,Coop,-20.00,0.00,CHF,COMPLETED,80.00',
      'ATM,Current,2026-12-01 08:00:00,2026-12-01 09:00:00,Cash at Bank,-50.00,1.00,EUR,COMPLETED,49.00',
      'CARD_PAYMENT,Current,2026-12-03 08:00:00,,Shop,-5.00,0.00,EUR,PENDING,',
      'CARD_PAYMENT,Current,2026-12-03 08:00:00,,Shop,-6.00,0.00,EUR,REVERTED,',
    ])
    expect(summarize(result)).toEqual(['2026-12-02 -20 CHF Coop', '2026-12-01 -51 EUR Cash at Bank'])
    expect(result.ok && result.candidates[1].isCashWithdrawal).toBe(true)
  })

  it('zählt Umsätze in unbekannten Währungen, statt sie falsch zu übernehmen', () => {
    const swedish = 'CARD_PAYMENT,Current,2026-12-01 09:00:00,2026-12-02 10:00:00,Butik,-200.00,0.00,SEK,COMPLETED,80.00'
    const euro = 'CARD_PAYMENT,Current,2026-12-01 09:00:00,2026-12-02 10:00:00,Shop,-2.00,0.00,EUR,COMPLETED,80.00'
    expect(read([revolutHeader, swedish, euro])).toMatchObject({ unsupportedCurrencyCount: 1, candidates: [{ note: 'Shop' }] })
    expect(read([revolutHeader, swedish])).toEqual({ ok: false, error: 'unsupportedCurrency' })
  })

  it('Wise: Händler, Empfänger oder Absender je nach Umsatz', () => {
    const result = read([
      '"TransferWise ID",Date,Amount,Currency,Description,"Payment Reference","Payer Name","Payee Name",Merchant',
      'CARD-1,14-12-2026,-9.00,GBP,Card transaction,,,,Boots',
      'TRANSFER-2,2026-12-13,-100.00,GBP,Sent money,Rent,,Example Landlord,',
      'TRANSFER-3,2026-12-12,50.00,GBP,Received money,,Example Friend,,',
    ])
    expect(summarize(result)).toEqual([
      '2026-12-14 -9 GBP Boots',
      '2026-12-13 -100 GBP Example Landlord',
      '2026-12-12 50 GBP Example Friend',
    ])
  })
})

it('erkennt Duplikate an der Währung aus der Datei', () => {
  const existing = buildTransaction({ date: '2026-12-14', amount: 3.7, note: 'Greggs', original: { amount: 3.2, currency: 'GBP' } })
  const csv = 'Date,Counter Party,Amount (GBP)\n14/12/2026,Greggs,-3.20'
  expect(readBankStatement(csv, [], [existing])).toMatchObject({ candidates: [{ isDuplicate: true }] })
})

it('hält Tabellen ohne eindeutige Betragsspalte nicht für einen Kontoauszug ohne Kopfzeile', () =>
  expect(read(['31/12/2026,Miete,1200.00,3800.00', '30/12/2026,Einkauf,20.00,5000.00'])).toEqual({ ok: false, error: 'missingColumns' }))
