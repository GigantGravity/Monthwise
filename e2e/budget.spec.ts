import { expect, test, type Page } from '@playwright/test'
import { addEntry, openApp, openCategories } from './helpers'

async function setFoodBudget(page: Page, budget: string) {
  await openCategories(page)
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
  const alerts = page.getByTestId('budget-alerts')
  const categoryRow = page.getByRole('region', { name: 'Wofür?' }).getByRole('button', { name: /Lebensmittel/ })

  await addEntry(page, { amount: '79', category: 'Lebensmittel' })
  await expect(alerts).toBeHidden()

  await addEntry(page, { amount: '6', category: 'Lebensmittel' })
  await expect(alerts).toHaveText('1 Budget fast aufgebraucht')
  await expect(categoryRow).toContainText('15,00 € übrig')

  await addEntry(page, { amount: '20', category: 'Lebensmittel' })
  await expect(alerts).toHaveText('1 Budget überschritten')
  await expect(categoryRow).toContainText('5,00 € über Budget')
})

test('Kategorien liegen auf dem Handy unter „Mehr“', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Am Desktop stehen die Kategorien in der Seitenleiste')
  await openApp(page)
  const tabBar = page.getByRole('navigation').last()
  await expect(tabBar.getByRole('button')).toHaveText(['Monat', 'Verlauf', '+', 'Ziele', 'Mehr'])

  await openCategories(page)
  await expect(page.getByRole('heading', { name: 'Kategorien' })).toBeVisible()
  await expect(tabBar.getByRole('button', { name: 'Mehr' })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('button', { name: 'Zurück zu Mehr' }).click()
  await expect(page.getByRole('button', { name: /Kategorien & Budgets/ })).toBeVisible()
})
