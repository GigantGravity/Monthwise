import { expect, test } from '@playwright/test'
import { addEntry, entryList, monthExpenseTotal, openApp } from './helpers'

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

test('Einnahmen und Rest bleiben in der Karte, auch wenn neben dem Ring kein Platz ist', async ({ page }) => {
  await openApp(page)
  await addEntry(page, { amount: '2650', category: 'Gehalt', kind: 'Einnahme' })
  await addEntry(page, { amount: '485000', category: 'Wohnen' })
  const summary = page.getByRole('region', { name: 'Monatssumme' })

  for (const width of [320, 375, 1024, 1180]) {
    await page.setViewportSize({ width, height: 800 })
    const card = (await summary.boundingBox())!
    for (const amount of ['2.650,00', '−482.350,00']) {
      const box = (await summary.getByText(amount).boundingBox())!
      expect(box.x, `${amount} bei ${width}px`).toBeGreaterThanOrEqual(card.x)
      expect(box.x + box.width, `${amount} bei ${width}px`).toBeLessThanOrEqual(card.x + card.width + 0.5)
    }
  }
})

test('Voller Monat zeigt zuerst die neuesten Einträge, die Summe zählt alle', async ({ page }) => {
  await openApp(page)
  await page.getByRole('button', { name: 'Kontoauszug importieren' }).click()
  const dialog = page.getByRole('dialog', { name: 'Kontoauszug importieren' })
  const rows = Array.from({ length: 150 }, (_, index) => `${String((index % 28) + 1).padStart(2, '0')}.03.2025;Laden ${index};-1,00`)
  const buffer = Buffer.from(['Datum;Name;Betrag', ...rows].join('\n'))
  await dialog.getByLabel('CSV-Datei').setInputFiles({ name: 'umsaetze.csv', mimeType: 'text/csv', buffer })
  await dialog.getByRole('button', { name: /150/ }).last().click()
  await dialog.getByRole('button', { name: /ansehen$/ }).click()

  await expect(monthExpenseTotal(page)).toContainText('150,00')
  await expect(page.getByText(/^Die neuesten 10\d von 150 Einträgen$/)).toBeVisible()
  await page.getByRole('button', { name: 'Mehr anzeigen' }).click()
  await expect(entryList(page).getByText(/^Laden \d+$/)).toHaveCount(150)
})

test('Leerer Monat führt direkt zum Import und zum ersten Eintrag', async ({ page }) => {
  await openApp(page)
  await page.getByRole('button', { name: 'Von Hand eintragen' }).click()
  await expect(page.getByRole('dialog', { name: 'Neuer Eintrag' })).toBeVisible()
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Kontoauszug importieren' }).click()
  const dialog = page.getByRole('dialog', { name: 'Kontoauszug importieren' })
  const today = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const csv = `Datum;Name;Betrag\n${today};Buchladen;-20,00`
  await dialog.getByLabel('CSV-Datei').setInputFiles({ name: 'konto.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
  await dialog.getByRole('button', { name: '1 Umsatz importieren' }).click()
  await expect(dialog.getByRole('status')).toHaveText('1 Umsatz wurde importiert.')
  await dialog.getByRole('button', { name: /ansehen$/ }).click()
  await expect(entryList(page).getByText('Buchladen')).toBeVisible()
})
