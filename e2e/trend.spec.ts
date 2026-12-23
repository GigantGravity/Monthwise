import { expect, test, type Page } from '@playwright/test'
import { addEntry, monthExpenseTotal, openApp } from './helpers'

const openTrend = (page: Page) => page.getByRole('button', { name: 'Verlauf' }).click()
const monthDetails = (page: Page) => page.getByTestId('trend-month')
const goToPreviousMonth = (page: Page) => page.getByRole('button', { name: 'Vorheriger Monat' }).click()

test.beforeEach(async ({ page }) => {
  await openApp(page)
})

test('Durchschnitt zählt nur volle Monate, Sparen zählt nicht als ausgegeben', async ({ page }) => {
  await addEntry(page, { amount: '10', category: 'Lebensmittel' })
  await goToPreviousMonth(page)
  await addEntry(page, { amount: '2000', category: 'Gehalt', kind: 'Einnahme' })
  await addEntry(page, { amount: '1000', category: 'Wohnen' })
  await openTrend(page)

  const averages = page.getByRole('region', { name: 'Durchschnitt' })
  await expect(averages).toContainText('1.000,00 €')
  await expect(averages).toContainText('50 %')
})

test('Monat wählen zeigt erst die Beträge, dann lässt er sich öffnen', async ({ page }) => {
  await addEntry(page, { amount: '10', category: 'Lebensmittel' })
  await goToPreviousMonth(page)
  await addEntry(page, { amount: '250', category: 'Shopping' })
  const previousMonth = (await page.getByRole('heading', { level: 1 }).textContent())!
  await openTrend(page)

  await expect(monthDetails(page)).toContainText('läuft noch')
  // Mit den Pfeiltasten wie bei jeder Radio-Gruppe
  await page.getByRole('radio', { name: /10,00 € ausgegeben/ }).focus()
  await page.keyboard.press('ArrowLeft')
  await expect(monthDetails(page)).toContainText(previousMonth)
  await expect(monthDetails(page)).toContainText('250,00 €')

  await monthDetails(page).getByRole('button', { name: 'Monat öffnen' }).click()
  await expect(monthExpenseTotal(page)).toHaveText('250,00 €')
})

test('Kategorie wählen zeigt nur ihre Entwicklung', async ({ page }) => {
  await addEntry(page, { amount: '10', category: 'Lebensmittel' })
  await addEntry(page, { amount: '30', category: 'Shopping' })
  await openTrend(page)
  await expect(monthDetails(page)).toContainText('40,00 €')

  await page
    .getByRole('region', { name: 'Größte Kategorien' })
    .getByRole('button', { name: /Shopping/ })
    .click()
  await expect(page.getByRole('heading', { name: 'Shopping pro Monat' })).toBeInViewport()
  await expect(monthDetails(page)).toContainText('30,00 €')
  await page.getByRole('button', { name: 'Alle zeigen' }).click()
  await expect(monthDetails(page)).toContainText('40,00 €')
})

test('Zeitraum bleibt beim Wechseln der Ansicht erhalten', async ({ page }) => {
  await openTrend(page)
  await page.getByRole('radio', { name: '24 Monate' }).click()
  await page.getByRole('button', { name: /^(Monat|Monatsübersicht)$/ }).click()
  await openTrend(page)
  await expect(page.getByRole('radio', { name: '24 Monate' })).toBeChecked()
})

test('Leerer Verlauf führt zum ersten Eintrag', async ({ page }) => {
  await openTrend(page)
  await expect(page.getByText('Noch kein Verlauf in diesem Zeitraum')).toBeVisible()
  await page.getByRole('button', { name: 'Von Hand eintragen' }).click()
  await expect(page.getByRole('dialog', { name: 'Neuer Eintrag' })).toBeVisible()
})
