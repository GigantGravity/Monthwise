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
  await dialog.getByLabel('Betrag', { exact: true }).fill(amount)
  await dialog.getByRole('button', { name: direction }).last().click()
  return dialog
}

test('Sparziel anlegen und Beträge buchen, die in der Monatsübersicht erscheinen', async ({ page }) => {
  await openApp(page)
  await openGoals(page)
  await page.getByRole('button', { name: 'Erstes Sparziel anlegen' }).click()

  const form = page.getByRole('dialog', { name: 'Neues Sparziel' })
  await form.getByRole('button', { name: 'Speichern' }).click()
  await expect(form.getByText('Bitte einen Namen eingeben.')).toBeVisible()
  await expect(form.getByText('Bitte einen gültigen Zielbetrag eingeben.')).toBeVisible()
  await form.getByLabel('Name').fill('Urlaub')
  await form.getByRole('radio', { name: 'Flug' }).click()
  await form.getByLabel('Zielbetrag').fill('1.500')
  await form.getByLabel('Vorher gespart').fill('300')
  await form.getByRole('button', { name: 'Speichern' }).click()
  await expect(form).toBeHidden()

  const goal = page.getByRole('article', { name: 'Sparziel Urlaub' })
  await expect(goal).toContainText('300,00 € von 1.500,00 €')
  await expect(goal).toContainText('Noch 1.200,00 €')

  await bookAmount(page, 'Urlaub', '1250', 'Einzahlen')
  await expect(goal).toContainText('Ziel erreicht')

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

async function createGoal(page: Page, { name, target, targetDate }: { name: string; target: string; targetDate?: string }) {
  await page.getByRole('button', { name: /Neues Ziel|Erstes Sparziel anlegen/ }).click()
  const form = page.getByRole('dialog', { name: 'Neues Sparziel' })
  await form.getByLabel('Name').fill(name)
  await form.getByLabel('Zielbetrag').fill(target)
  if (targetDate) await form.getByLabel('Zieldatum').fill(targetDate)
  await form.getByRole('button', { name: 'Speichern' }).click()
  return form
}

test('Buchungen stehen am Sparziel, lassen sich zurücknehmen und behalten ihre Art', async ({ page }) => {
  await openApp(page)
  await openGoals(page)
  await createGoal(page, { name: 'Laptop', target: '900' })
  const goal = page.getByRole('article', { name: 'Sparziel Laptop' })

  // Nachträglich buchen
  await goal.getByRole('button', { name: 'Betrag buchen' }).click()
  const booking = page.getByRole('dialog', { name: 'Laptop' })
  await booking.getByLabel('Betrag', { exact: true }).fill('100')
  await booking.getByLabel('Datum').fill('2099-01-01')
  await booking.getByRole('button', { name: 'Einzahlen' }).click()
  await expect(booking.getByRole('alert')).toHaveText('Bitte ein Datum bis heute wählen.')
  await booking.getByLabel('Datum').fill('2026-01-15')
  await booking.getByRole('button', { name: 'Einzahlen' }).click()
  await expect(goal).toContainText('100,00 € von 900,00 €')

  // Zweite Buchung zurücknehmen
  await bookAmount(page, 'Laptop', '50', 'Einzahlen')
  await expect(goal).toContainText('150,00 € von 900,00 €')
  await page.getByRole('button', { name: 'Rückgängig' }).click()
  await expect(goal).toContainText('100,00 € von 900,00 €')

  // Vom Ziel zum Eintrag: die Art ist fest, der Betrag änderbar
  await goal.getByRole('button', { name: '1 Buchung anzeigen' }).click()
  await goal.getByRole('button', { name: /Einzahlung.*15\. Januar 2026/ }).click()
  const entry = page.getByRole('dialog', { name: 'Eintrag bearbeiten' })
  await expect(entry.getByText('Einzahlung für das Sparziel „Laptop“')).toBeVisible()
  await expect(entry.getByRole('radio', { name: 'Einnahme', exact: true })).toHaveCount(0)
  await entry.getByLabel('Betrag', { exact: true }).fill('120')
  await entry.getByRole('button', { name: 'Speichern' }).click()
  await expect(goal).toContainText('120,00 € von 900,00 €')
})

test('Zieldatum zeigt den nötigen Monatsbetrag und Eingaben sind abgesichert', async ({ page }) => {
  await openApp(page)
  await openGoals(page)
  const today = new Date()
  const inTenMonths = new Date(today.getFullYear(), today.getMonth() + 10, 15)
  const targetDate = `${inTenMonths.getFullYear()}-${String(inTenMonths.getMonth() + 1).padStart(2, '0')}-15`
  await createGoal(page, { name: 'Fahrrad', target: '1.000', targetDate })
  const goal = page.getByRole('article', { name: 'Sparziel Fahrrad' })
  await expect(goal).toContainText('100 € im Monat bis')
  await page.reload()
  await openGoals(page)
  await expect(goal).toContainText('100 € im Monat bis')

  // Gleicher Name wird abgelehnt
  const duplicate = await createGoal(page, { name: 'fahrrad', target: '5' })
  await expect(duplicate.getByRole('alert')).toHaveText('Ein Sparziel mit diesem Namen gibt es schon.')

  // Schließen mit Änderungen fragt nach
  page.removeAllListeners('dialog')
  page.once('dialog', (dialog) => dialog.dismiss())
  await duplicate.getByRole('button', { name: 'Schließen' }).click()
  await expect(duplicate).toBeVisible()
  page.once('dialog', (dialog) => dialog.accept())
  await duplicate.getByRole('button', { name: 'Schließen' }).click()
  await expect(duplicate).toBeHidden()
})
