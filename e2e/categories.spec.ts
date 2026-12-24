import { expect, test, type Page } from '@playwright/test'
import { addEntry, openApp, openCategories } from './helpers'

const expenses = (page: Page) => page.getByRole('region', { name: 'Ausgaben' })

async function editCategory(page: Page, name: string) {
  await expenses(page).getByRole('button', { name }).click()
  return page.getByRole('dialog', { name: 'Kategorie bearbeiten' })
}

test('Kategorien zeigen verbrauchte Budgets und melden ungültige Eingaben', async ({ page }) => {
  await openApp(page)
  await addEntry(page, { amount: '145', category: 'Restaurant & Café' })
  await openCategories(page)
  await expect(page.getByTestId('overall-budget')).toBeHidden()

  let dialog = await editCategory(page, 'Restaurant & Café')
  const budget = dialog.getByLabel(/^Monatsbudget/)
  await budget.fill('viel')
  await dialog.getByRole('button', { name: 'Speichern' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Bitte einen gültigen Betrag eingeben.')
  await budget.fill('120')
  await dialog.getByRole('button', { name: 'Speichern' }).click()

  await expect(expenses(page).getByRole('button', { name: 'Restaurant & Café' })).toContainText('25,00 € über Budget')
  await expect(page.getByTestId('overall-budget')).toContainText('von 120,00 €')

  dialog = await editCategory(page, 'Restaurant & Café')
  await dialog.getByLabel(/^Monatsbudget/).fill('')
  await dialog.getByRole('button', { name: 'Speichern' }).click()
  await expect(page.getByTestId('overall-budget')).toBeHidden()
})

test('Doppelte Kategorienamen werden abgelehnt', async ({ page }) => {
  await openApp(page)
  await openCategories(page)
  await page.getByRole('button', { name: '+ Neu' }).click()
  const dialog = page.getByRole('dialog', { name: 'Neue Kategorie' })
  await dialog.getByLabel('Name').fill('lebensmittel')
  await dialog.getByRole('button', { name: 'Speichern' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Eine Kategorie mit diesem Namen gibt es schon.')
  await dialog.getByLabel('Name').fill('Haustier')
  await dialog.getByRole('button', { name: 'Speichern' }).click()
  await expect(expenses(page).getByRole('button', { name: 'Haustier' })).toBeVisible()
})

test('Kategorie mit Einträgen behält ihre Art, beim Löschen ziehen die Einträge um', async ({ page }) => {
  await openApp(page)
  await addEntry(page, { amount: '30', category: 'Shopping' })
  await openCategories(page)

  const dialog = await editCategory(page, 'Shopping')
  await expect(dialog.getByRole('radio', { name: 'Einnahme' })).toBeHidden()
  await dialog.getByRole('button', { name: 'Löschen' }).click()
  const deletion = page.getByRole('dialog', { name: '„Shopping“ löschen?' })
  await expect(deletion).toContainText('Ein Eintrag gehört zu dieser Kategorie')
  await deletion.getByLabel('Einträge verschieben nach').selectOption({ label: 'Freizeit' })
  await deletion.getByRole('button', { name: 'Löschen' }).click()

  await expect(expenses(page).getByRole('button', { name: 'Shopping' })).toBeHidden()
  await expect(expenses(page).getByRole('button', { name: 'Freizeit' })).toContainText('30,00 €')
})

test('Schließen einer geänderten Kategorie fragt nach', async ({ page }) => {
  await openApp(page)
  await openCategories(page)
  const dialog = await editCategory(page, 'Reisen')
  await dialog.getByLabel('Name').fill('Urlaub')

  page.removeAllListeners('dialog') // openApp bestätigt sonst jede Rückfrage
  page.once('dialog', (question) => void question.dismiss())
  await page.keyboard.press('Escape')
  await expect(dialog.getByLabel('Name')).toHaveValue('Urlaub')

  page.once('dialog', (question) => void question.accept())
  await page.keyboard.press('Escape')
  await expect(expenses(page).getByRole('button', { name: 'Reisen' })).toBeVisible()
})
