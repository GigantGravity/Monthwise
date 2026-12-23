import { expect, test } from '@playwright/test'
import { addEntry, openApp } from './helpers'

test('Kategorie antippen klappt ihre Einträge auf, von dort lassen sie sich bearbeiten', async ({ page }) => {
  await openApp(page)
  await addEntry(page, { amount: '40', category: 'Lebensmittel', note: 'Wochenmarkt' })
  await addEntry(page, { amount: '15', category: 'Freizeit', note: 'Kino' })

  const breakdown = page.getByRole('region', { name: 'Wofür?' })
  const category = breakdown.getByRole('button', { name: /Lebensmittel/ })
  await expect(category).toHaveAttribute('aria-expanded', 'false')
  await category.click()
  await expect(category).toHaveAttribute('aria-expanded', 'true')
  const entry = breakdown.getByRole('button', { name: /Wochenmarkt/ })
  await expect(entry).toBeInViewport()
  await expect(breakdown.getByText('Kino')).toBeHidden()

  await entry.click()
  await expect(page.getByRole('dialog', { name: 'Eintrag bearbeiten' })).toBeVisible()
  await page.keyboard.press('Escape')

  await category.click()
  await expect(entry).toBeHidden()
})

test('Kleine Kategorien sind zusammengefasst und lassen sich einblenden', async ({ page }) => {
  await openApp(page)
  const names = ['Wohnen', 'Lebensmittel', 'Mobilität', 'Shopping', 'Freizeit', 'Gesundheit', 'Reisen']
  for (const [index, category] of names.entries()) await addEntry(page, { amount: String(100 - index * 10), category })

  const breakdown = page.getByRole('region', { name: 'Wofür?' })
  await expect(breakdown.getByRole('button', { name: /Reisen/ })).toBeHidden()
  await breakdown.getByRole('button', { name: /2 weitere Kategorien.*90,00/ }).click()
  await expect(breakdown.getByRole('button', { name: /Reisen/ })).toBeVisible()
  await breakdown.getByRole('button', { name: 'Weniger anzeigen' }).click()
  await expect(breakdown.getByRole('button', { name: /Reisen/ })).toBeHidden()
})
