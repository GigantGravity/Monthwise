import { expect, test, type Page } from '@playwright/test'
import { openApp, openCategories } from './helpers'

async function editFoodCategory(page: Page) {
  await page
    .getByRole('region', { name: 'Ausgaben' })
    .getByRole('button', { name: /Lebensmittel/ })
    .click()
  return page.getByRole('dialog', { name: 'Kategorie bearbeiten' })
}

test('eigenes Symbol für eine Kategorie auswählen und behalten', async ({ page }) => {
  await openApp(page)
  await openCategories(page)

  let dialog = await editFoodCategory(page)
  await dialog.getByRole('button', { name: 'Farbe und Symbol ändern' }).click()
  const symbols = dialog.getByRole('radiogroup', { name: 'Symbol' })
  await expect(symbols.getByRole('radio', { name: 'Lebensmittel' })).toHaveAttribute('aria-checked', 'true')
  await symbols.getByRole('radio', { name: 'Pizza' }).click()
  await dialog.getByRole('button', { name: 'Speichern' }).click()

  await page.reload()
  await openCategories(page)
  dialog = await editFoodCategory(page)
  await dialog.getByRole('button', { name: 'Farbe und Symbol ändern' }).click()
  await expect(dialog.getByRole('radio', { name: 'Pizza' })).toHaveAttribute('aria-checked', 'true')
})

test('neue Kategorie bekommt eine noch freie Farbe, vergebene Farben sind markiert', async ({ page }) => {
  await openApp(page)
  await openCategories(page)
  await page.getByRole('button', { name: '+ Neu' }).click()

  const colors = page.getByRole('dialog', { name: 'Neue Kategorie' }).getByRole('radiogroup', { name: 'Farbe' })
  await expect(colors.getByRole('radio', { checked: true })).toHaveAccessibleName('Hellgrün')
  await expect(colors.getByRole('radio', { name: 'Grün (schon vergeben)' })).toBeVisible()
})
