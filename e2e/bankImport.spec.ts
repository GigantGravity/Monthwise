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
  await dialog.getByRole('button', { name: /ansehen$/ }).click()

  await expect(monthExpenseTotal(page)).toHaveText('745,50 €')
  await expect(entryList(page).getByText('Hausverwaltung Muster')).toBeVisible()

  await importCsv(page)
  await expect(dialog.getByTestId('import-summary')).toHaveText('3 Umsätze gefunden')
  await expect(dialog.getByTestId('skipped-duplicate')).toContainText('3 bereits vorhanden')
  await expect(dialog.getByRole('button', { name: '0 Umsätze importieren' })).toBeDisabled()
})

test('PayPal-Abbuchungen im Kontoauszug sind abgewählt, damit sie nicht doppelt zählen', async ({ page }) => {
  await openApp(page)
  const payPalRow =
    'Girokonto;DE00;GENO;Volksbank;{day};{day};PayPal Europe S.a.r.l. et Cie S.C.A;DE04;;Lastschrift;Ihr Einkauf bei Amazon;-49,99;EUR;0'
  await importCsv(page, createVolksbankCsv([payPalRow]))

  const dialog = page.getByRole('dialog', { name: 'Kontoauszug importieren' })
  await dialog.getByText('1 Zahlung über PayPal').click()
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
  await dialog.getByText('1 Bargeldabhebung').click()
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
  await dialog.getByRole('button', { name: /ansehen$/ }).click()

  await expect(entryList(page).getByText('WHOLE FOODS')).toBeVisible()
  await expect(entryList(page).getByText('50,00 $')).toBeVisible()
})

test('Kreditkarten-Abrechnung ist in Kontoauszug und Kartenauszug abgewählt, damit sie nicht doppelt zählt', async ({ page }) => {
  await page.clock.setFixedTime('2026-12-22T12:00:00+01:00')
  await openApp(page)
  const billRow = 'Girokonto;DE00;GENO;Volksbank;{day};{day};American Express Europe;DE05;;Lastschrift;Abrechnung;-50,00;EUR;0'
  await importCsv(page, createVolksbankCsv([billRow]))

  const dialog = page.getByRole('dialog', { name: 'Kontoauszug importieren' })
  await dialog.getByText('1 Kreditkarten-Abrechnung').click()
  await expect(dialog.getByLabel('American Express Europe übernehmen')).not.toBeChecked()
  await dialog.getByRole('button', { name: '3 Umsätze importieren' }).click()
  await dialog.getByRole('button', { name: /ansehen$/ }).click()

  const cardRows = ['Date,Description,Card Member,Amount', '12/15/2026,BUCHLADEN,J DOE,50.00', '12/14/2026,PAYMENT RECEIVED,J DOE,-50.00']
  await importCsv(page, cardRows.join('\n'))
  await expect(dialog.getByTestId('skipped-cardCredit')).toContainText('1 Zahlung an deine Kreditkarte')
  await dialog.getByRole('button', { name: '1 Umsatz importieren' }).click()
  await dialog.getByRole('button', { name: /ansehen$/ }).click()

  await expect(monthExpenseTotal(page)).toHaveText('795,50 €')
})

const KIOSK_CSV = [
  'Datum;Name;Betrag;Währung',
  '05.11.2026;Kiosk am Eck;-3,00;EUR',
  '04.11.2026;Kiosk am Eck;-4,00;EUR',
  '02.10.2026;Kiosk am Eck;-5,00;EUR',
  '01.10.2026;REWE;-20,00;EUR',
].join('\n')

test('Import: Eine Kategorie gilt für alle Umsätze eines Händlers, einzelne lassen sich ändern', async ({ page }) => {
  await openApp(page)
  await importCsv(page, KIOSK_CSV)
  const dialog = page.getByRole('dialog', { name: 'Kontoauszug importieren' })
  const unknownMerchants = dialog.getByRole('region', { name: 'Bitte prüfen' })
  const kioskCategory = unknownMerchants.getByLabel('Kategorie für Kiosk am Eck', { exact: true })
  await expect(unknownMerchants.getByText('REWE')).toBeHidden()

  await kioskCategory.selectOption({ label: 'Lebensmittel' })
  await unknownMerchants.getByRole('button', { name: '3 Umsätze anzeigen' }).click()
  await expect(unknownMerchants.getByLabel(/^Kategorie für Kiosk am Eck, .*4\. Nov/).locator('option:checked')).toHaveText('Lebensmittel')
  await unknownMerchants.getByLabel(/^Kategorie für Kiosk am Eck, .*4\. Nov/).selectOption({ label: 'Freizeit' })
  await expect(kioskCategory.locator('option:checked')).toHaveText('Verschiedene Kategorien')
  await unknownMerchants.getByLabel(/^Kiosk am Eck, .*5\. Nov.* übernehmen/).uncheck()
  await expect(dialog.getByRole('button', { name: '3 Umsätze importieren' })).toBeInViewport()
})

test('Import: Danach führt ein Knopf zum neuesten Monat, Rückgängig entfernt alles wieder', async ({ page }) => {
  await openApp(page)
  await page.getByRole('button', { name: 'Kontoauszug importieren' }).click()
  const dialog = page.getByRole('dialog', { name: 'Kontoauszug importieren' })
  await dialog.getByLabel('CSV-Datei').setInputFiles({ name: 'konto.csv', mimeType: 'text/csv', buffer: Buffer.from(KIOSK_CSV) })
  const importButton = dialog.getByRole('button', { name: '4 Umsätze importieren' })
  await importButton.click()
  await expect(dialog.getByText('Oktober 2026 bis November 2026')).toBeVisible()

  await dialog.getByRole('button', { name: 'Import rückgängig machen' }).click()
  await importButton.click()
  await dialog.getByRole('button', { name: 'November 2026 ansehen' }).click()
  await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible()
  await expect(monthExpenseTotal(page)).toHaveText('7,00 €')
})

test('Import: Schließen fragt nach, sobald etwas geändert wurde', async ({ page }) => {
  await openApp(page)
  await importCsv(page, KIOSK_CSV)
  const dialog = page.getByRole('dialog', { name: 'Kontoauszug importieren' })
  await dialog.getByLabel('REWE übernehmen').uncheck()

  page.removeAllListeners('dialog') // openApp bestätigt sonst jede Rückfrage
  page.once('dialog', (question) => void question.dismiss())
  await page.keyboard.press('Escape')
  await expect(dialog.getByLabel('REWE übernehmen')).not.toBeChecked()

  page.once('dialog', (question) => void question.accept())
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('Import: PDF wird erklärt, danach geht eine hineingezogene CSV-Datei', async ({ page }) => {
  await openApp(page)
  await page.getByRole('button', { name: 'Kontoauszug importieren' }).click()
  await page.getByLabel('CSV-Datei').setInputFiles({ name: 'auszug.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7') })
  await expect(page.getByRole('alert')).toContainText('PDF- oder Excel-Datei')

  const dataTransfer = await page.evaluateHandle((csv) => {
    const transfer = new DataTransfer()
    transfer.items.add(new File([csv], 'konto.csv', { type: 'text/csv' }))
    return transfer
  }, KIOSK_CSV)
  await page.getByTestId('statement-drop-zone').dispatchEvent('drop', { dataTransfer })
  await expect(page.getByTestId('import-summary')).toHaveText('4 Umsätze gefunden')
})
