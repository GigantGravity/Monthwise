import { expect, test, type Page } from '@playwright/test'
import { AUTH_PORT } from '../playwright.config'
import { addEntry, monthExpenseTotal, openApp } from './helpers'

const languageSection = (page: Page, name: string) => page.getByRole('region', { name, exact: true })

async function addEnglishEntry(page: Page, amount: string, category: string, note: string) {
  await page.getByRole('button', { name: 'Add entry' }).click()
  const dialog = page.getByRole('dialog', { name: 'New entry' })
  await dialog.getByLabel('Amount').fill(amount)
  await dialog.getByRole('button', { name: category }).click()
  await dialog.getByPlaceholder('e.g. Tesco').fill(note)
  await dialog.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(dialog).toBeHidden()
}

test.describe('mit englischem Browser', () => {
  test.use({ locale: 'en-US' })

  test('startet die App auf Englisch und versteht englische Beträge', async ({ page }) => {
    await openApp(page)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await addEnglishEntry(page, '1,500', 'Groceries', 'Market')
    await expect(monthExpenseTotal(page)).toHaveText('€1,500.00')
    await expect(page.getByRole('region', { name: 'Entries' }).getByText('Today')).toBeVisible()
  })

  test('schlägt beim Import passende Kategorien mit englischen Namen vor', async ({ page }) => {
    await openApp(page)
    await page.getByRole('button', { name: /^(More|Settings)$/ }).click()
    await page.getByRole('button', { name: 'Import bank statement (CSV)' }).click()
    const dialog = page.getByRole('dialog', { name: 'Import bank statement' })
    const csv = 'Datum;Name;Betrag\n22.12.2026;REWE;-50,00'
    await dialog.getByLabel('CSV file').setInputFiles({ name: 'umsaetze.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
    await expect(dialog.getByLabel('Category for REWE').locator('option:checked')).toContainText('Groceries')
  })

  test('zeigt die Anmeldung auf Englisch', async ({ page }) => {
    await page.goto(`http://localhost:${AUTH_PORT}`)
    await page.getByRole('radio', { name: 'Sign up' }).click()
    await expect(page.getByRole('list', { name: 'Password requirements' })).toContainText('At least 8 characters')
  })
})

test('Sprache wechseln übersetzt App und Standardkategorien und bleibt nach dem Neuladen', async ({ page }) => {
  await openApp(page)
  await addEntry(page, { amount: '12,50', category: 'Lebensmittel', note: 'Markt' })
  await page.getByRole('button', { name: /^(Mehr|Einstellungen)$/ }).click()
  await languageSection(page, 'Sprache').getByRole('radio', { name: 'English' }).click()

  await page.reload()
  await expect(monthExpenseTotal(page)).toHaveText('€12.50')
  await expect(page.getByRole('region', { name: 'Entries' }).getByText('Groceries')).toBeVisible()

  await page.getByRole('button', { name: /^(More|Settings)$/ }).click()
  await languageSection(page, 'Language').getByRole('radio', { name: 'Deutsch' }).click()
  await page.getByRole('button', { name: /^(Monat|Monatsübersicht)$/ }).click()
  await expect(monthExpenseTotal(page)).toHaveText('12,50 €')
  await expect(page.getByRole('region', { name: 'Einträge' }).getByText('Lebensmittel')).toBeVisible()
})
