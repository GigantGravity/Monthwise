import { expect, test } from '@playwright/test'
import { openApp } from './helpers'

test('Sparziel anlegen, einzahlen, entnehmen und nach Neuladen wiederfinden', async ({ page }) => {
  await openApp(page)
  await page.getByRole('button', { name: /^Budget/ }).click()
  await page.getByRole('button', { name: '+ Neues Ziel' }).click()

  const form = page.getByRole('dialog', { name: 'Neues Sparziel' })
  await form.getByRole('button', { name: 'Speichern' }).click()
  await expect(form.getByRole('alert')).toHaveText('Bitte einen Namen eingeben.')
  await form.getByLabel('Name').fill('Urlaub')
  await form.getByRole('radio', { name: '✈️' }).click()
  await form.getByLabel('Zielbetrag').fill('1.500')
  await form.getByLabel('Schon gespart').fill('300')
  await form.getByRole('button', { name: 'Speichern' }).click()
  await expect(form).toBeHidden()

  const goal = page.getByRole('article', { name: 'Sparziel Urlaub' })
  await expect(goal).toContainText('300,00 € von 1.500,00 €')
  await expect(goal).toContainText('20 %')
  await expect(goal).toContainText('Noch 1.200,00 €')

  await goal.getByRole('button', { name: 'Betrag buchen' }).click()
  const deposit = page.getByRole('dialog', { name: '✈️ Urlaub' })
  await deposit.getByLabel('Betrag').fill('1250')
  await deposit.getByRole('button', { name: 'Einzahlen' }).last().click()
  await expect(goal).toContainText('🎉 Ziel erreicht')

  await goal.getByRole('button', { name: 'Betrag buchen' }).click()
  await deposit.getByRole('radio', { name: 'Entnehmen' }).click()
  await deposit.getByLabel('Betrag').fill('50')
  await deposit.getByRole('button', { name: 'Entnehmen' }).last().click()
  await expect(goal).toContainText('1.500,00 € von 1.500,00 €')

  await page.reload()
  await page.getByRole('button', { name: /^Budget/ }).click()
  await expect(goal).toContainText('1.500,00 € von 1.500,00 €')

  await goal.getByRole('button', { name: 'Urlaub bearbeiten' }).click()
  await page.getByRole('dialog', { name: 'Sparziel bearbeiten' }).getByRole('button', { name: 'Löschen' }).click()
  await expect(goal).toBeHidden()
  await expect(page.getByText('Erstes Sparziel anlegen')).toBeVisible()
})
