import { expect, test, type Page } from '@playwright/test'
import { addEntry, entryList, monthExpenseTotal, openApp } from './helpers'

const openSettings = (page: Page) => page.getByRole('button', { name: /^(Mehr|Einstellungen)$/ }).click()
const openMonth = (page: Page) => page.getByRole('button', { name: /^(Monat|Monatsübersicht)$/ }).click()

test.beforeEach(async ({ page }) => {
  // Fester Tag, damit der Kurs feststeht: 22.12.2026, 1 EUR = 1,0690 USD
  await page.clock.setFixedTime('2026-12-22T12:00:00+01:00')
  await openApp(page)
})

async function addDollarEntry(page: Page, correctedAmount?: string) {
  await page.getByRole('button', { name: 'Eintrag hinzufügen' }).click()
  const dialog = page.getByRole('dialog', { name: 'Neuer Eintrag' })
  await dialog.getByLabel('Betrag', { exact: true }).fill('50')
  await dialog.getByLabel('Währung').selectOption('USD')
  await expect(dialog.getByLabel('Umgerechnet in EUR')).toHaveValue('46,77')
  if (correctedAmount) await dialog.getByLabel('Umgerechnet in EUR').fill(correctedAmount)
  await dialog.getByRole('button', { name: 'Shopping' }).click()
  await dialog.getByPlaceholder('z. B. Rewe').fill('Buch')
  await dialog.getByRole('button', { name: 'Hinzufügen' }).click()
  await expect(dialog).toBeHidden()
}

test('Eintrag in Fremdwährung wird umgerechnet und zeigt den Originalbetrag', async ({ page }) => {
  await addDollarEntry(page)
  await expect(monthExpenseTotal(page)).toHaveText('46,77 €')
  await expect(entryList(page).getByText('50,00 $')).toBeVisible()

  await page.reload()
  await expect(monthExpenseTotal(page)).toHaveText('46,77 €')
})

test('Umgerechneter Betrag lässt sich korrigieren und bleibt beim Bearbeiten erhalten', async ({ page }) => {
  await addDollarEntry(page, '47,90')
  await expect(monthExpenseTotal(page)).toHaveText('47,90 €')

  await entryList(page).getByText('Buch').click()
  const dialog = page.getByRole('dialog', { name: 'Eintrag bearbeiten' })
  await expect(dialog.getByLabel('Umgerechnet in EUR')).toHaveValue('47,9')
  await dialog.getByRole('button', { name: 'Tageskurs verwenden' }).click()
  await dialog.getByRole('button', { name: 'Speichern' }).click()
  await expect(monthExpenseTotal(page)).toHaveText('46,77 €')
})

test('Primärwährung wechseln rechnet alle Einträge um', async ({ page }) => {
  await addDollarEntry(page)
  await addEntry(page, { amount: '100', category: 'Lebensmittel', note: 'Markt' })

  await openSettings(page)
  await page.getByLabel('Primärwährung').selectOption('USD')
  await openMonth(page)
  await expect(monthExpenseTotal(page)).toHaveText('156,90 $')
  await expect(entryList(page).getByText('100,00 €')).toBeVisible()

  await openSettings(page)
  await page.getByLabel('Primärwährung').selectOption('EUR')
  await openMonth(page)
  await expect(monthExpenseTotal(page)).toHaveText('146,77 €')
})

test('Kontoauszug eines Dollar-Kontos wird beim Import umgerechnet', async ({ page }) => {
  await openSettings(page)
  await page.getByRole('button', { name: 'Kontoauszug importieren (CSV)' }).click()
  const dialog = page.getByRole('dialog', { name: 'Kontoauszug importieren' })
  const csv = 'Datum;Name;Betrag\n22.12.2026;Coffee Shop;-50,00'
  await dialog.getByLabel('CSV-Datei').setInputFiles({ name: 'umsaetze.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
  await dialog.getByLabel('Kategorie für Coffee Shop').selectOption({ label: 'Freizeit' })
  await dialog.getByLabel('Währung des Kontos').selectOption('USD')
  await expect(dialog.getByLabel('Kategorie für Coffee Shop').locator('option:checked')).toHaveText('Freizeit')
  await expect(dialog.getByText('−50,00 $')).toBeVisible()
  await dialog.getByRole('button', { name: '1 Umsatz importieren' }).click()
  await dialog.getByRole('button', { name: 'Dezember 2026 ansehen' }).click()

  await expect(monthExpenseTotal(page)).toHaveText('46,77 €')
})
