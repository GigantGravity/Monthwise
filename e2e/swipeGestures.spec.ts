import { expect, test } from '@playwright/test'
import { addEntry, entryList, monthExpenseTotal, openApp, openCategories, swipe } from './helpers'

test.beforeEach(async ({ page }) => {
  await openApp(page)
})

test('Eintrag nach links wischen löscht ihn ohne Rückfrage, aber mit Rückgängig', async ({ page }) => {
  await addEntry(page, { amount: '10', category: 'Shopping', note: 'Socken' })
  await addEntry(page, { amount: '4', category: 'Shopping', note: 'Kaugummi' })
  const confirmations: string[] = []
  page.on('dialog', (dialog) => confirmations.push(dialog.message()))
  const monthBeforeSwipe = await page.getByRole('heading', { level: 1 }).textContent()

  await swipe(entryList(page).getByRole('button', { name: /Socken/ }), -150)

  await expect(monthExpenseTotal(page)).toHaveText('4,00 €')
  expect(confirmations).toEqual([])
  await expect(entryList(page).getByText('Kaugummi')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(monthBeforeSwipe!) // Monat wechselt dabei nicht

  await page.getByRole('button', { name: 'Rückgängig' }).click()
  await expect(monthExpenseTotal(page)).toHaveText('14,00 €')
})

test('Kurzes Wischen löscht nichts', async ({ page }) => {
  await addEntry(page, { amount: '10', category: 'Shopping', note: 'Socken' })
  const row = entryList(page).getByRole('button', { name: /Socken/ })
  await swipe(row, -40, 0, { isSlow: true })
  await expect(row).toHaveCSS('transform', 'none') // wieder an seinem Platz
  await expect(monthExpenseTotal(page)).toHaveText('10,00 €')
})

test('Schnelles Wischen löscht auch auf kurzer Strecke', async ({ page }) => {
  await addEntry(page, { amount: '10', category: 'Shopping', note: 'Socken' })
  await swipe(entryList(page).getByRole('button', { name: /Socken/ }), -70)
  await expect(monthExpenseTotal(page)).toHaveText('0,00 €')
})

test('Eintrag bleibt, wenn das System abbricht, man zurückwischt oder ihn im Gleiten auffängt', async ({ page }) => {
  await addEntry(page, { amount: '10', category: 'Shopping', note: 'Socken' })
  const row = entryList(page).getByRole('button', { name: /Socken/ })
  for (const ending of [{ isCancelled: true }, { isReversed: true }, { isCaught: true }]) {
    await swipe(row, -150, 0, ending)
    await expect(row).toHaveCSS('transform', 'none')
    await expect(monthExpenseTotal(page)).toHaveText('10,00 €')
  }
})

test('Seitlich wischen wechselt den Monat', async ({ page }) => {
  const monthTitle = page.getByRole('heading', { level: 1 })
  const currentMonth = await monthTitle.textContent()
  const summary = page.getByTestId('month-expense-total')

  await swipe(summary, 150)
  await expect(monthTitle).not.toHaveText(currentMonth!)
  await swipe(summary, -150)
  await expect(monthTitle).toHaveText(currentMonth!)
})

test('Fenster nach unten wischen schließt es', async ({ page }) => {
  await page.getByRole('button', { name: 'Eintrag hinzufügen' }).click()
  const dialog = page.getByRole('dialog', { name: 'Neuer Eintrag' })
  await swipe(dialog.getByTestId('sheet-grabber'), 0, 150)
  await expect(dialog).toBeHidden()
})

test('Hinweis auf die Wischgeste erscheint am Touchscreen, bis man ihn bestätigt', async ({ page, isMobile }) => {
  await addEntry(page, { amount: '10', category: 'Shopping', note: 'Socken' })
  const hint = entryList(page).getByText('Wische einen Eintrag nach links')
  if (!isMobile) return expect(hint).toBeHidden()

  await entryList(page).getByRole('button', { name: 'Verstanden' }).click()
  await expect(hint).toBeHidden()
  await page.reload()
  await expect(entryList(page).getByText('Socken')).toBeVisible()
  await expect(hint).toBeHidden()
})

test('Wer beim Wischen das Verwerfen ablehnt, behält das Fenster mit seinen Änderungen', async ({ page }) => {
  await openCategories(page)
  await page.getByRole('button', { name: /Shopping/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Name').fill('Kleidung')
  page.removeAllListeners('dialog')
  page.once('dialog', (question) => void question.dismiss())
  await swipe(dialog.getByTestId('sheet-grabber'), 0, 150)
  await expect(dialog.getByLabel('Name')).toHaveValue('Kleidung')
  await expect(dialog.getByLabel('Name')).toBeInViewport()
})
