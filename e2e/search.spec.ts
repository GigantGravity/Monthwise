import { expect, test } from '@playwright/test'
import { addEntry, entryList, openApp } from './helpers'

test('Einträge nach Text, Betrag und Zeitraum suchen und Treffer bearbeiten', async ({ page }) => {
  await openApp(page)
  await addEntry(page, { amount: '45', category: 'Lebensmittel', note: 'Rewe Wocheneinkauf' })
  await addEntry(page, { amount: '8', category: 'Lebensmittel', note: 'Rewe Brötchen' })
  await addEntry(page, { amount: '12', category: 'Freizeit', note: 'Kino' })

  await page.getByRole('button', { name: 'Einträge suchen' }).click()
  await expect(page.getByRole('heading', { name: 'Suchen' })).toBeVisible()
  const summary = page.getByTestId('search-summary')
  const results = entryList(page)

  await page.getByLabel('Suchbegriff').fill('rewe')
  await expect(summary).toHaveText('2 Treffer · Ausgaben 53,00 €')
  await expect(results.getByText('Kino')).toBeHidden()

  await page.getByLabel('Betrag ab').fill('10')
  await expect(summary).toHaveText('1 Treffer · Ausgaben 45,00 €')
  await expect(results.getByText('Rewe Wocheneinkauf')).toBeVisible()

  await page.getByLabel('Von').fill('2099-01-01')
  await expect(results.getByText('Keine passenden Einträge gefunden.')).toBeVisible()

  await page.getByRole('button', { name: 'Filter zurücksetzen' }).click()
  await page.getByLabel('Suchbegriff').fill('kino')
  await results.getByText('Kino').click()
  const editDialog = page.getByRole('dialog', { name: 'Eintrag bearbeiten' })
  await editDialog.getByLabel('Betrag').fill('15')
  await editDialog.getByRole('button', { name: 'Speichern' }).click()
  await expect(summary).toHaveText('1 Treffer · Ausgaben 15,00 €')

  await page.getByRole('button', { name: 'Suche schließen' }).click()
  await expect(page.getByTestId('month-expense-total')).toHaveText('68,00 €')
})
