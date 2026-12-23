import { expect, test, type Page } from '@playwright/test'
import { entryList, monthExpenseTotal, openApp } from './helpers'

/** Kontoauszug im Format der Volksbanken mit Umsätzen im aktuellen Monat */
function createVolksbankCsv(extraRows: string[] = []) {
  const today = new Date()
  const day = (dayOfMonth: number) =>
    `${String(dayOfMonth).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.${today.getFullYear()}`
  return [
    'Bezeichnung Auftragskonto;IBAN Auftragskonto;BIC Auftragskonto;Bankname Auftragskonto;Buchungstag;Valutadatum;Name Zahlungsbeteiligter;IBAN Zahlungsbeteiligter;BIC (SWIFT-Code) Zahlungsbeteiligter;Buchungstext;Verwendungszweck;Betrag;Waehrung;Saldo nach Buchung',
    `Girokonto;DE00;GENO;Volksbank;${day(1)};${day(1)};Beispiel GmbH;DE01;;Lohn/Gehalt;Gehalt;2.000,00;EUR;2.000,00`,
    `Girokonto;DE00;GENO;Volksbank;${day(1)};${day(1)};Hausverwaltung Muster;DE02;;Dauerauftrag;Miete;-700,00;EUR;1.300,00`,
    `Girokonto;DE00;GENO;Volksbank;${day(1)};${day(1)};REWE Markt GmbH;DE03;;Kartenzahlung;Einkauf;-45,50;EUR;1.254,50`,
    ...extraRows.map((row) => row.replaceAll('{day}', day(1))),
  ].join('\n')
}

async function importCsv(page: Page, csv = createVolksbankCsv()) {
  await page.getByRole('button', { name: /^(Mehr|Einstellungen)$/ }).click()
  await page.getByRole('button', { name: 'Kontoauszug importieren (CSV)' }).click()
  await page.getByLabel('CSV-Datei').setInputFiles({ name: 'umsaetze.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
}

test('Kontoauszug importieren: Umsätze werden kategorisiert übernommen und nicht doppelt importiert', async ({ page }) => {
  await openApp(page)
  await importCsv(page)

  const dialog = page.getByRole('dialog', { name: 'Kontoauszug importieren' })
  await expect(dialog.getByTestId('import-summary')).toContainText('3 Umsätze gefunden')
  await expect(dialog.getByLabel('Kategorie für REWE Markt GmbH')).toHaveValue(/.+/)
  await expect(dialog.getByLabel('Kategorie für REWE Markt GmbH').locator('option:checked')).toHaveText(/Lebensmittel/)
  await dialog.getByRole('button', { name: '3 Umsätze importieren' }).click()
  await expect(dialog.getByRole('status')).toHaveText('3 Umsätze wurden importiert.')
  await dialog.getByRole('button', { name: 'Fertig' }).click()

  await page.getByRole('button', { name: /^(Monat|Monatsübersicht)$/ }).click()
  await expect(monthExpenseTotal(page)).toHaveText('745,50 €')
  await expect(entryList(page).getByText('Hausverwaltung Muster')).toBeVisible()

  await importCsv(page)
  await expect(dialog.getByTestId('import-summary')).toContainText('3 bereits vorhanden')
  await expect(dialog.getByRole('button', { name: '0 Umsätze importieren' })).toBeDisabled()
})

test('PayPal-Abbuchungen im Kontoauszug sind abgewählt, damit sie nicht doppelt zählen', async ({ page }) => {
  await openApp(page)
  const payPalRow =
    'Girokonto;DE00;GENO;Volksbank;{day};{day};PayPal Europe S.a.r.l. et Cie S.C.A;DE04;;Lastschrift;Ihr Einkauf bei Amazon;-49,99;EUR;0'
  await importCsv(page, createVolksbankCsv([payPalRow]))

  const dialog = page.getByRole('dialog', { name: 'Kontoauszug importieren' })
  await expect(dialog.getByTestId('paypal-hint')).toContainText('Eine Zahlung über PayPal ist abgewählt')
  await expect(dialog.getByLabel('PayPal Europe S.a.r.l. et Cie S.C.A übernehmen')).not.toBeChecked()
  await expect(dialog.getByRole('button', { name: '3 Umsätze importieren' })).toBeEnabled()
})

test('Datei ohne Kontoumsätze wird abgelehnt', async ({ page }) => {
  await openApp(page)
  await page.getByRole('button', { name: /^(Mehr|Einstellungen)$/ }).click()
  await page.getByRole('button', { name: 'Kontoauszug importieren (CSV)' }).click()
  await page
    .getByLabel('CSV-Datei')
    .setInputFiles({ name: 'kontakte.csv', mimeType: 'text/csv', buffer: Buffer.from('Name;Telefon\nMax;123') })
  await expect(page.getByRole('alert')).toContainText('keine Spalten für Datum und Betrag')
})

test('Bargeldabhebungen im Kontoauszug sind abgewählt, damit sie nicht doppelt zählen', async ({ page }) => {
  await openApp(page)
  const cashRow = 'Girokonto;DE00;GENO;Volksbank;{day};{day};Volksbank Geldautomat;;;Auszahlung GAA;GA NR00001234;-100,00;EUR;0'
  await importCsv(page, createVolksbankCsv([cashRow]))

  const dialog = page.getByRole('dialog', { name: 'Kontoauszug importieren' })
  await expect(dialog.getByTestId('cash-hint')).toContainText('Eine Bargeldabhebung ist abgewählt')
  await expect(dialog.getByLabel('Volksbank Geldautomat übernehmen')).not.toBeChecked()
  await expect(dialog.getByRole('button', { name: '3 Umsätze importieren' })).toBeVisible()
})

test('Kreditkarte aus den USA: Währung wird erkannt, umgekehrte Vorzeichen lassen sich umschalten', async ({ page }) => {
  await page.clock.setFixedTime('2026-12-22T12:00:00+01:00')
  await openApp(page)
  await importCsv(page, 'Date,Description,Amount (USD)\n12/15/2026,WHOLE FOODS,50.00')

  const dialog = page.getByRole('dialog', { name: 'Kontoauszug importieren' })
  await expect(dialog.getByText('+50,00 $')).toBeVisible()
  await dialog.getByRole('checkbox', { name: /Ausgaben sind in dieser Datei positive Beträge/ }).check()
  await expect(dialog.getByText('−50,00 $')).toBeVisible()
  await expect(dialog.getByLabel('Kategorie für WHOLE FOODS').locator('option:checked')).toHaveText('Lebensmittel')
  await dialog.getByRole('button', { name: '1 Umsatz importieren' }).click()
  await dialog.getByRole('button', { name: 'Fertig' }).click()

  await page.getByRole('button', { name: /^(Monat|Monatsübersicht)$/ }).click()
  await expect(entryList(page).getByText('WHOLE FOODS')).toBeVisible()
  await expect(entryList(page).getByText('50,00 $')).toBeVisible()
})

test('Kreditkarten-Abrechnung ist in Kontoauszug und Kartenauszug abgewählt, damit sie nicht doppelt zählt', async ({ page }) => {
  await page.clock.setFixedTime('2026-12-22T12:00:00+01:00')
  await openApp(page)
  const billRow = 'Girokonto;DE00;GENO;Volksbank;{day};{day};American Express Europe;DE05;;Lastschrift;Abrechnung;-50,00;EUR;0'
  await importCsv(page, createVolksbankCsv([billRow]))

  const dialog = page.getByRole('dialog', { name: 'Kontoauszug importieren' })
  await expect(dialog.getByTestId('card-bill-hint')).toContainText('Eine Kreditkarten-Abrechnung ist abgewählt')
  await expect(dialog.getByLabel('American Express Europe übernehmen')).not.toBeChecked()
  await dialog.getByRole('button', { name: '3 Umsätze importieren' }).click()
  await dialog.getByRole('button', { name: 'Fertig' }).click()

  const cardRows = ['Date,Description,Card Member,Amount', '12/15/2026,BUCHLADEN,J DOE,50.00', '12/14/2026,PAYMENT RECEIVED,J DOE,-50.00']
  await importCsv(page, cardRows.join('\n'))
  await expect(dialog.getByTestId('card-credit-hint')).toContainText('Eine Zahlung an deine Kreditkarte ist abgewählt')
  await dialog.getByRole('button', { name: '1 Umsatz importieren' }).click()
  await dialog.getByRole('button', { name: 'Fertig' }).click()

  await page.getByRole('button', { name: /^(Monat|Monatsübersicht)$/ }).click()
  await expect(monthExpenseTotal(page)).toHaveText('795,50 €')
})
