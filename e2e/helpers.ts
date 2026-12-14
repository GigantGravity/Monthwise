import { expect, type Locator, type Page } from '@playwright/test'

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

/** Wischt mit dem Finger über ein Element (Strecke in Pixeln, negativ = nach links bzw. oben) */
export async function swipe(locator: Locator, deltaX: number, deltaY = 0) {
  const box = await locator.boundingBox()
  if (!box) throw new Error('Element ist nicht sichtbar')
  const startX = box.x + box.width / 2
  const startY = box.y + Math.min(box.height / 2, 20)
  const pointer = { pointerType: 'touch', pointerId: 1, isPrimary: true, bubbles: true }
  await locator.dispatchEvent('pointerdown', { ...pointer, clientX: startX, clientY: startY })
  for (const step of [0.25, 0.5, 0.75, 1]) {
    await locator.dispatchEvent('pointermove', { ...pointer, clientX: startX + deltaX * step, clientY: startY + deltaY * step })
  }
  await locator.dispatchEvent('pointerup', { ...pointer, clientX: startX + deltaX, clientY: startY + deltaY })
}

/** Am Desktop direkt in der Seitenleiste, auf dem Handy unter „Mehr“ */
export async function openCategories(page: Page) {
  const sidebarEntry = page.getByRole('button', { name: 'Kategorien', exact: true })
  if (await sidebarEntry.isVisible()) return sidebarEntry.click()
  await page.getByRole('button', { name: 'Mehr' }).click()
  await page.getByRole('button', { name: /Kategorien & Budgets/ }).click()
}
