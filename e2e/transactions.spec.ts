import { expect, test } from '@playwright/test'
import { addEntry, entryList, monthExpenseTotal, openApp } from './helpers'

test.beforeEach(async ({ page }) => {
  await openApp(page)
})

test('Ausgabe erfassen: erscheint in Summe und Liste und bleibt nach Neuladen erhalten', async ({ page }) => {
  await addEntry(page, { amount: '84,37', category: 'Lebensmittel', note: 'Rewe' })
  await addEntry(page, { amount: '15', category: 'Mobilität', note: 'Tanken' })

  await expect(monthExpenseTotal(page)).toHaveText('99,37 €')
  await expect(entryList(page).getByText('Rewe')).toBeVisible()

  await page.reload()
  await expect(monthExpenseTotal(page)).toHaveText('99,37 €')
  await expect(entryList(page).getByText('Tanken')).toBeVisible()
})

test('Einnahme erfassen: "Übrig" wird berechnet', async ({ page }) => {
  await addEntry(page, { amount: '2000', category: 'Gehalt', kind: 'Einnahme' })
  await addEntry(page, { amount: '500', category: 'Wohnen' })

  await expect(page.getByRole('region', { name: 'Monatssumme' })).toContainText('1.500,00 €')
})

test('Eintrag bearbeiten und löschen', async ({ page }) => {
  await addEntry(page, { amount: '10', category: 'Shopping', note: 'Socken' })

  await entryList(page).getByText('Socken').click()
  const editDialog = page.getByRole('dialog', { name: 'Eintrag bearbeiten' })
  await editDialog.getByLabel('Betrag').fill('12,50')
  await editDialog.getByRole('button', { name: 'Speichern' }).click()
  await expect(monthExpenseTotal(page)).toHaveText('12,50 €')

  await entryList(page).getByText('Socken').click()
  await page.getByRole('dialog', { name: 'Eintrag bearbeiten' }).getByRole('button', { name: 'Löschen' }).click()
  await expect(monthExpenseTotal(page)).toHaveText('0,00 €')
  await expect(entryList(page).getByText('Noch keine Einträge')).toBeVisible()
})

test('Ungültige Eingaben werden abgefangen', async ({ page }) => {
  await page.getByRole('button', { name: 'Eintrag hinzufügen' }).click()
  const dialog = page.getByRole('dialog', { name: 'Neuer Eintrag' })

  await dialog.getByRole('button', { name: 'Hinzufügen' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Bitte einen gültigen Betrag eingeben.')

  await dialog.getByLabel('Betrag').fill('5')
  await dialog.getByRole('button', { name: 'Hinzufügen' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Bitte eine Kategorie wählen.')
})
