import { expect, test } from '@playwright/test'
import { addEntry, openApp } from './helpers'

test('Monatsbudget festlegen und Restbetrag in der Übersicht sehen', async ({ page }) => {
  await openApp(page)

  await page.getByRole('button', { name: 'Kategorien' }).click()
  await page
    .getByRole('region', { name: 'Ausgaben' })
    .getByRole('button', { name: /Lebensmittel/ })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Kategorie bearbeiten' })
  await dialog.getByPlaceholder('z. B. 400').fill('400')
  await dialog.getByRole('button', { name: 'Speichern' }).click()

  await page.getByRole('button', { name: 'Monat' }).click()
  await addEntry(page, { amount: '150', category: 'Lebensmittel' })
  await expect(page.getByText('250,00 € übrig')).toBeVisible()

  await addEntry(page, { amount: '300', category: 'Lebensmittel' })
  await expect(page.getByText('50,00 € über Budget')).toBeVisible()
})
