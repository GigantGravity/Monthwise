import { expect, test, type Page } from '@playwright/test'
import { addEntry, openApp } from './helpers'

async function setFoodBudget(page: Page, budget: string) {
  await page.getByRole('button', { name: 'Kategorien' }).click()
  await page
    .getByRole('region', { name: 'Ausgaben' })
    .getByRole('button', { name: /Lebensmittel/ })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Kategorie bearbeiten' })
  await dialog.getByPlaceholder('z. B. 400').fill(budget)
  await dialog.getByRole('button', { name: 'Speichern' }).click()
  await page.getByRole('button', { name: 'Monat' }).click()
}

test('Monatsbudget festlegen und Restbetrag in der Übersicht sehen', async ({ page }) => {
  await openApp(page)
  await setFoodBudget(page, '400')

  await addEntry(page, { amount: '150', category: 'Lebensmittel' })
  await expect(page.getByText('250,00 € übrig')).toBeVisible()

  await addEntry(page, { amount: '300', category: 'Lebensmittel' })
  await expect(page.getByText('50,00 € über Budget').first()).toBeVisible()
})

test('Warnung, sobald 80 % des Budgets erreicht sind', async ({ page }) => {
  await openApp(page)
  await setFoodBudget(page, '100')
  const alerts = page.getByRole('region', { name: 'Budget-Warnungen' })

  await addEntry(page, { amount: '79', category: 'Lebensmittel' })
  await expect(alerts).toBeHidden()

  await addEntry(page, { amount: '6', category: 'Lebensmittel' })
  await expect(alerts).toContainText('Budget fast aufgebraucht')
  await expect(alerts).toContainText('85 % verbraucht, noch 15,00 €')

  await addEntry(page, { amount: '20', category: 'Lebensmittel' })
  await expect(alerts).toContainText('Budget überschritten')
  await expect(alerts).toContainText('5,00 € über Budget')
})
