import { expect, type Page } from '@playwright/test'

interface EntryDetails {
  amount: string
  category: string
  note?: string
  kind?: 'Ausgabe' | 'Einnahme'
}

export async function openApp(page: Page) {
  page.on('dialog', (dialog) => void dialog.accept())
  await page.goto('/')
  await expect(page.getByTestId('month-expense-total')).toBeVisible()
}

export async function addEntry(page: Page, { amount, category, note, kind = 'Ausgabe' }: EntryDetails) {
  await page.getByRole('button', { name: 'Eintrag hinzufügen' }).click()
  const dialog = page.getByRole('dialog', { name: 'Neuer Eintrag' })
  await dialog.getByRole('radio', { name: kind }).click()
  await dialog.getByLabel('Betrag').fill(amount)
  await dialog.getByRole('button', { name: category }).click()
  if (note) await dialog.getByPlaceholder('z. B. Rewe').fill(note)
  await dialog.getByRole('button', { name: 'Hinzufügen' }).click()
  await expect(dialog).toBeHidden()
}

export const monthExpenseTotal = (page: Page) => page.getByTestId('month-expense-total')
export const entryList = (page: Page) => page.getByRole('region', { name: 'Einträge' })
