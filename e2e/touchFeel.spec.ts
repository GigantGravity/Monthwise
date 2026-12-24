import { expect, test } from '@playwright/test'
import { AUTH_PORT } from '../playwright.config'
import { addEntry, entryList, openApp } from './helpers'

test('Knöpfe reagieren beim Drücken und lassen ihren Text nicht markieren', async ({ page }) => {
  await openApp(page)
  const button = page.getByRole('button', { name: 'Vorheriger Monat' })
  await expect(button).toHaveCSS('user-select', 'none')
  await expect(button).toHaveCSS('touch-action', 'manipulation')
  await expect(button).toHaveCSS('opacity', '1')

  await button.hover()
  await page.mouse.down()
  await expect(button).toHaveCSS('opacity', '0.7')
  await page.mouse.up()

  await expect(page.getByTestId('month-expense-total')).not.toHaveCSS('user-select', 'none') // Inhalte bleiben kopierbar
})

test('Gedrückter Eintrag färbt sich, ohne die Löschfläche durchscheinen zu lassen', async ({ page }) => {
  await openApp(page)
  await addEntry(page, { amount: '10', category: 'Shopping', note: 'Socken' })
  const row = entryList(page).getByRole('button', { name: /Socken/ })
  await row.hover()
  const colorBefore = await row.evaluate((element) => getComputedStyle(element).backgroundColor)
  await page.mouse.down()
  await expect(row).not.toHaveCSS('background-color', colorBefore)
  await expect(row).toHaveCSS('opacity', '1')
})

test('Suchen auf der Tastatur schließt am Handy die Tastatur', async ({ page, isMobile }) => {
  await openApp(page)
  await page.getByRole('button', { name: 'Einträge suchen' }).click()
  const searchField = page.getByRole('searchbox')
  await searchField.fill('Rewe')
  await searchField.press('Enter')
  if (isMobile) await expect(searchField).not.toBeFocused()
  else await expect(searchField).toBeFocused()
  await expect(searchField).toHaveValue('Rewe')
})

test('Sichtbares Passwort wird von der Tastatur nicht verändert', async ({ page }) => {
  await page.goto(`http://localhost:${AUTH_PORT}/`)
  await page.getByRole('button', { name: 'Passwort anzeigen' }).click()
  const passwordField = page.locator('input[autocomplete$="password"]')
  await expect(passwordField).toHaveAttribute('type', 'text')
  await expect(passwordField).toHaveAttribute('autocapitalize', 'none')
  await expect(passwordField).toHaveAttribute('autocorrect', 'off')
})
