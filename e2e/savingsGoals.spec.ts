import { expect, test, type Page } from '@playwright/test'
import { entryList, monthExpenseTotal, openApp } from './helpers'

const openGoals = (page: Page) => page.getByRole('button', { name: /^(Ziele|Sparziele)$/ }).click()
const openMonth = (page: Page) => page.getByRole('button', { name: /^(Monat|Monatsübersicht)$/ }).click()

async function bookAmount(page: Page, goalName: string, amount: string, direction: 'Einzahlen' | 'Entnehmen') {
  await page
    .getByRole('article', { name: `Sparziel ${goalName}` })
    .getByRole('button', { name: 'Betrag buchen' })
    .click()
  const dialog = page.getByRole('dialog', { name: new RegExp(goalName) })
  await dialog.getByRole('radio', { name: direction }).click()
  await dialog.getByLabel('Betrag').fill(amount)
  await dialog.getByRole('button', { name: direction }).last().click()
  return dialog
}

test('Sparziel anlegen und Beträge buchen, die in der Monatsübersicht erscheinen', async ({ page }) => {
  await openApp(page)
  await openGoals(page)
  await page.getByRole('button', { name: '+ Neues Ziel' }).click()

  const form = page.getByRole('dialog', { name: 'Neues Sparziel' })
  await form.getByRole('button', { name: 'Speichern' }).click()
  await expect(form.getByRole('alert')).toHaveText('Bitte einen Namen eingeben.')
  await form.getByLabel('Name').fill('Urlaub')
  await form.getByRole('radio', { name: '✈️' }).click()
  await form.getByLabel('Zielbetrag').fill('1.500')
  await form.getByLabel('Vorher gespart').fill('300')
  await form.getByRole('button', { name: 'Speichern' }).click()
  await expect(form).toBeHidden()

  const goal = page.getByRole('article', { name: 'Sparziel Urlaub' })
  await expect(goal).toContainText('300,00 € von 1.500,00 €')
  await expect(goal).toContainText('Noch 1.200,00 €')

  await bookAmount(page, 'Urlaub', '1250', 'Einzahlen')
  await expect(goal).toContainText('🎉 Ziel erreicht')

  const tooMuch = await bookAmount(page, 'Urlaub', '5000', 'Entnehmen')
  await expect(tooMuch.getByRole('alert')).toHaveText('Du kannst höchstens 1.550,00 € entnehmen.')
  await tooMuch.getByRole('button', { name: 'Schließen' }).click()

  await bookAmount(page, 'Urlaub', '50', 'Entnehmen')
  await expect(goal).toContainText('1.500,00 € von 1.500,00 €')

  await openMonth(page)
  await expect(monthExpenseTotal(page)).toHaveText('1.250,00 €')
  await expect(page.getByRole('region', { name: 'Monatssumme' })).toContainText('50,00 €')
  await expect(entryList(page).getByText('Sparziel: Urlaub')).toHaveCount(2)

  // Eine gebuchte Einzahlung in der Monatsübersicht löschen: das Sparziel passt sich an
  await entryList(page)
    .getByRole('button', { name: /Sparziel: Urlaub.*1\.250,00/ })
    .click()
  await page.getByRole('dialog', { name: 'Eintrag bearbeiten' }).getByRole('button', { name: 'Löschen' }).click()
  await openGoals(page)
  await expect(goal).toContainText('250,00 € von 1.500,00 €')

  await page.reload()
  await openGoals(page)
  await expect(goal).toContainText('250,00 € von 1.500,00 €')

  await goal.getByRole('button', { name: 'Urlaub bearbeiten' }).click()
  await page.getByRole('dialog', { name: 'Sparziel bearbeiten' }).getByRole('button', { name: 'Löschen' }).click()
  await expect(goal).toBeHidden()
  await expect(page.getByText('Erstes Sparziel anlegen')).toBeVisible()
})
