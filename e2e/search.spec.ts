import { expect, test, type Page } from '@playwright/test'
import { addEntry, entryList, openApp } from './helpers'

const openSearch = (page: Page) => page.getByRole('button', { name: 'Einträge suchen' }).click()

/** Am Desktop sind die genauen Filter immer sichtbar */
async function openFilters(page: Page) {
  const toggle = page.getByRole('button', { name: /^Zeitraum und Betrag/ })
  if (await toggle.isVisible()) await toggle.click()
}

test('Einträge nach Text, Betrag und Zeitraum suchen und Treffer bearbeiten', async ({ page }) => {
  await openApp(page)
  await addEntry(page, { amount: '45', category: 'Lebensmittel', note: 'Rewe Wocheneinkauf' })
  await addEntry(page, { amount: '8', category: 'Lebensmittel', note: 'Rewe Brötchen' })
  await addEntry(page, { amount: '12', category: 'Freizeit', note: 'Kino' })

  await page.getByRole('button', { name: 'Einträge suchen' }).click()
  await expect(page.getByRole('heading', { name: 'Suchen' })).toBeVisible()
  const summary = page.getByTestId('search-summary')
  const results = entryList(page)

  await page.getByLabel('Suchbegriff').fill('rewe')
  await expect(summary).toContainText('Ausgaben53,00 €2 Treffer')
  await expect(results.getByText('Kino')).toBeHidden()

  await openFilters(page)
  await page.getByLabel('Betrag ab').fill('10')
  await expect(summary).toContainText('Ausgaben45,00 €1 Treffer')
  await expect(results.getByText('Rewe Wocheneinkauf')).toBeVisible()

  await page.getByLabel('Von').fill('2099-01-01')
  await expect(results.getByText('Keine passenden Einträge gefunden.')).toBeVisible()

  await page.getByRole('button', { name: 'Zurücksetzen' }).click()
  await page.getByLabel('Suchbegriff').fill('kino')
  await results.getByText('Kino').click()
  const editDialog = page.getByRole('dialog', { name: 'Eintrag bearbeiten' })
  await editDialog.getByLabel('Betrag').fill('15')
  await editDialog.getByRole('button', { name: 'Speichern' }).click()
  await expect(summary).toContainText('Ausgaben15,00 €1 Treffer')

  await page.getByRole('button', { name: 'Suche schließen' }).click()
  await expect(page.getByTestId('month-expense-total')).toHaveText('68,00 €')
})

test('findet Beträge und Kategorien, ohne dass die Schreibweise genau stimmt', async ({ page }) => {
  await openApp(page)
  await addEntry(page, { amount: '46,12', category: 'Restaurant & Café', note: 'Müller' })
  await addEntry(page, { amount: '8', category: 'Lebensmittel', note: 'Markt' })
  await openSearch(page)

  for (const text of ['cafe', 'mueller', '46,12', '46']) {
    await page.getByLabel('Suchbegriff').fill(text)
    await expect(page.getByTestId('search-summary')).toContainText('46,12 €1 Treffer')
  }

  // Vorschlag antippen statt tippen
  await page.getByRole('button', { name: 'Zurücksetzen' }).click()
  await page.getByRole('button', { name: 'Lebensmittel' }).click()
  await expect(page.getByLabel('Suchbegriff')).toHaveValue('Lebensmittel')
  await expect(entryList(page).getByText('Markt')).toBeVisible()
})

test('erklärt widersprüchliche Filter und hilft ohne Treffer weiter', async ({ page }) => {
  await openApp(page)
  await addEntry(page, { amount: '12', category: 'Freizeit', note: 'Kino' })
  await openSearch(page)
  await page.getByLabel('Suchbegriff').fill('kino')
  await openFilters(page)

  await page.getByLabel('Von').fill('2026-12-20')
  await page.getByLabel('Bis', { exact: true }).fill('2026-12-01')
  await expect(page.getByRole('alert')).toHaveText('Liegt vor „Von“.')
  await page.getByLabel('Betrag ab').fill('abc')
  await expect(page.getByText('Bitte einen gültigen Betrag eingeben.')).toBeVisible()

  await page.getByRole('button', { name: 'Filter entfernen' }).click()
  await expect(entryList(page).getByText('Kino')).toBeVisible()
  await expect(page.getByLabel('Suchbegriff')).toHaveValue('kino')

  await page.getByRole('button', { name: 'Letztes Jahr' }).click()
  await expect(entryList(page).getByText('Keine passenden Einträge gefunden.')).toBeVisible()
  await page.getByRole('button', { name: 'Dieses Jahr' }).click()
  await expect(entryList(page).getByText('Kino')).toBeVisible()
})

test('merkt sich die Suche beim Bereichswechsel und schließt mit Escape', async ({ page }) => {
  await openApp(page)
  await addEntry(page, { amount: '12', category: 'Freizeit', note: 'Kino' })
  await openSearch(page)
  const searchField = page.getByLabel('Suchbegriff')
  await searchField.fill('kino')

  await page.getByRole('button', { name: 'Verlauf' }).click()
  await page.getByRole('button', { name: /^(Monat|Monatsübersicht)$/ }).click()
  await openSearch(page)
  await expect(searchField).toHaveValue('kino')

  await searchField.press('Escape')
  await expect(searchField).toHaveValue('')
  await searchField.press('Escape')
  await expect(searchField).toBeHidden()
})

test('zeigt viele Treffer schrittweise, die Summe zählt alle', async ({ page }) => {
  const rows = Array.from({ length: 150 }, (_, index) => {
    const day = String((index % 28) + 1).padStart(2, '0')
    const month = String((index % 5) + 1).padStart(2, '0')
    return `${day}.${month}.2025;Laden ${index};-1,00`
  })
  await openApp(page)
  await page.getByRole('button', { name: /^(Mehr|Einstellungen)$/ }).click()
  await page.getByRole('button', { name: 'Kontoauszug importieren (CSV)' }).click()
  const dialog = page.getByRole('dialog', { name: 'Kontoauszug importieren' })
  const buffer = Buffer.from(['Datum;Name;Betrag', ...rows].join('\n'))
  await dialog.getByLabel('CSV-Datei').setInputFiles({ name: 'umsaetze.csv', mimeType: 'text/csv', buffer })
  await dialog.getByRole('button', { name: /150/ }).last().click()
  await dialog.getByRole('button', { name: /ansehen/ }).click()

  await openSearch(page)
  await page.getByLabel('Suchbegriff').fill('laden')
  await expect(page.getByTestId('search-summary')).toContainText('150,00 €150 Treffer')
  await expect(entryList(page).getByText('28. ', { exact: false }).first()).toContainText('2025')
  await expect(page.getByText(/^Die neuesten 10\d von 150 Einträgen$/)).toBeVisible()
  await page.getByRole('button', { name: 'Mehr anzeigen' }).click()
  await expect(entryList(page).getByText(/^Laden \d+$/)).toHaveCount(150)
  await expect(page.getByRole('button', { name: 'Mehr anzeigen' })).toBeHidden()
})
