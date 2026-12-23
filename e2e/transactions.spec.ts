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

  await page.getByTestId('undo-toast').getByRole('button', { name: 'Rückgängig' }).click()
  await expect(monthExpenseTotal(page)).toHaveText('12,50 €')
  await expect(page.getByTestId('undo-toast')).toBeEmpty()
  await page.reload()
  await expect(entryList(page).getByText('Socken')).toBeVisible()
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

test('Mehrere Einträge auswählen und gemeinsam löschen', async ({ page }) => {
  await addEntry(page, { amount: '10', category: 'Shopping', note: 'Socken' })
  await addEntry(page, { amount: '20', category: 'Shopping', note: 'Mütze' })
  await addEntry(page, { amount: '5', category: 'Shopping', note: 'Schal' })

  const list = entryList(page)
  await list.getByRole('button', { name: 'Auswählen' }).click()
  await list.getByRole('checkbox', { name: 'Socken' }).click()
  await list.getByRole('checkbox', { name: 'Mütze' }).click()
  await expect(list.getByText('2 ausgewählt')).toBeVisible()
  await list.getByRole('button', { name: 'Löschen' }).click()

  await expect(monthExpenseTotal(page)).toHaveText('5,00 €')
  await expect(list.getByText('Schal')).toBeVisible()
  await expect(list.getByRole('button', { name: 'Auswählen' })).toBeVisible()

  await expect(page.getByTestId('undo-toast')).toContainText('2 Einträge gelöscht')
  await page.getByRole('button', { name: 'Rückgängig' }).click()
  await expect(monthExpenseTotal(page)).toHaveText('35,00 €')
})

test('Tastatur öffnet sich auf dem Handy erst beim Antippen des Betrags', async ({ page, isMobile }) => {
  await page.getByRole('button', { name: 'Eintrag hinzufügen' }).click()
  const amountField = page.getByRole('dialog', { name: 'Neuer Eintrag' }).getByLabel('Betrag')
  if (isMobile) await expect(amountField).not.toBeFocused()
  else await expect(amountField).toBeFocused()
})

test('Kategorien im Eintragsformular sind nach Bereichen gruppiert', async ({ page }) => {
  await page.getByRole('button', { name: 'Eintrag hinzufügen' }).click()
  const dialog = page.getByRole('dialog', { name: 'Neuer Eintrag' })

  const foodGroup = dialog.getByRole('group', { name: 'Essen & Trinken' })
  await expect(foodGroup.getByRole('button')).toHaveText(['Lebensmittel', 'Restaurant & Café'])
  await expect(dialog.getByRole('group', { name: 'Mobilität' }).getByRole('button', { name: 'Reisen' })).toBeVisible()
})

test('Mehrmals nacheinander löschen: Rückgängig holt alle Einträge zurück, auch per Tastatur', async ({ page }) => {
  await addEntry(page, { amount: '10', category: 'Shopping', note: 'Socken' })
  await addEntry(page, { amount: '20', category: 'Shopping', note: 'Mütze' })
  for (const note of ['Socken', 'Mütze']) {
    await entryList(page).getByText(note).click()
    await page.getByRole('dialog', { name: 'Eintrag bearbeiten' }).getByRole('button', { name: 'Löschen' }).click()
    await expect(entryList(page).getByRole('heading', { name: 'Einträge' })).toBeFocused()
  }
  await expect(page.getByTestId('undo-toast')).toContainText('2 Einträge gelöscht')

  await page.keyboard.press('Control+z')
  await expect(monthExpenseTotal(page)).toHaveText('30,00 €')
})

test('Rückgängig verdeckt die Leiste im Auswahlmodus nicht', async ({ page }) => {
  for (const note of ['Socken', 'Mütze', 'Schal']) await addEntry(page, { amount: '10', category: 'Shopping', note })
  const list = entryList(page)
  for (const note of ['Socken', 'Mütze']) {
    await list.getByRole('button', { name: 'Auswählen' }).click()
    await list.getByRole('checkbox', { name: note }).click()
    // Klickt nur, wenn nichts darüber liegt
    await list.getByRole('button', { name: 'Löschen' }).click()
  }
  await page.getByRole('button', { name: 'Rückgängig' }).click()
  await expect(monthExpenseTotal(page)).toHaveText('30,00 €')
})

test('Rückgängig verschwindet von selbst, aber nicht während man es bedient', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Zeiger und Tastaturfokus gibt es nur am Desktop')
  await page.clock.install()
  await addEntry(page, { amount: '10', category: 'Shopping', note: 'Socken' })
  await entryList(page).getByText('Socken').click()
  await page.getByRole('dialog', { name: 'Eintrag bearbeiten' }).getByRole('button', { name: 'Löschen' }).click()

  const undoButton = page.getByRole('button', { name: 'Rückgängig' })
  await undoButton.focus()
  await page.clock.runFor(30_000)
  await expect(undoButton).toBeVisible()
  await undoButton.blur()
  await page.clock.runFor(11_000)
  await expect(undoButton).toBeHidden()
})
