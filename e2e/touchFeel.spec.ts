import { expect, test, type Page } from '@playwright/test'
import { AUTH_PORT } from '../playwright.config'
import { addEntry, entryList, openApp } from './helpers'

/** Tut so, als liefe die App vom Startbildschirm eines iPhones mit Aussparung */
async function emulateInstalledApp(page: Page, topInset: number) {
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: topInset } })
  // Chrome kann „display-mode: standalone“ nicht vortäuschen, deshalb gelten die Regeln dafür hier immer
  const changedRuleCount = await page.evaluate(() => {
    const rules = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules])
    const installedAppRules = rules.filter((rule) => rule instanceof CSSMediaRule && rule.conditionText.includes('standalone'))
    installedAppRules.forEach((rule) => ((rule as CSSMediaRule).media.mediaText = 'all'))
    return installedAppRules.length
  })
  expect(changedRuleCount).toBeGreaterThan(0)
}

test('Knöpfe reagieren beim Drücken und lassen ihren Text nicht markieren', async ({ page }) => {
  await openApp(page)
  const button = page.getByRole('button', { name: 'Vorheriger Monat' })
  await expect(button).toHaveCSS('user-select', 'none')
  await expect(button).toHaveCSS('touch-action', 'manipulation')
  await expect(button).toHaveCSS('opacity', '1')

  await button.hover()
  await page.mouse.down()
  await expect(button).toHaveCSS('opacity', '0.7')
  await page.mouse.up()

  await expect(page.getByTestId('month-expense-total')).not.toHaveCSS('user-select', 'none') // Inhalte bleiben kopierbar
})

test('Gedrückter Eintrag färbt sich, ohne die Löschfläche durchscheinen zu lassen', async ({ page }) => {
  await openApp(page)
  await addEntry(page, { amount: '10', category: 'Shopping', note: 'Socken' })
  const row = entryList(page).getByRole('button', { name: /Socken/ })
  await row.hover()
  const colorBefore = await row.evaluate((element) => getComputedStyle(element).backgroundColor)
  await page.mouse.down()
  await expect(row).not.toHaveCSS('background-color', colorBefore)
  await expect(row).toHaveCSS('opacity', '1')
})

test('In der installierten App liegt ein dunkler Streifen hinter der weißen Uhr', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await openApp(page)
  const readStrip = () =>
    page.evaluate(() => {
      const { height, backgroundColor, content } = getComputedStyle(document.body, '::before')
      return { height, backgroundColor, isShown: content !== 'none' }
    })
  expect((await readStrip()).isShown).toBe(false) // im Browser nicht nötig

  await emulateInstalledApp(page, 59)
  const strip = await readStrip()
  expect(strip.height).toBe('59px')
  const probe = await page.evaluate((color) => {
    const context = document.createElement('canvas').getContext('2d')!
    context.fillStyle = color
    context.fillRect(0, 0, 1, 1)
    return [...context.getImageData(0, 0, 1, 1).data]
  }, strip.backgroundColor)
  expect(Math.max(...probe.slice(0, 3))).toBeLessThan(80)
  expect((await page.getByRole('heading', { level: 1 }).boundingBox())!.y).toBeGreaterThanOrEqual(59)

  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveClass(/dark/)
  const pageColor = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect((await readStrip()).backgroundColor).toBe(pageColor) // im Dunkelmodus nicht zu sehen
})

test('Suchen auf der Tastatur schließt am Handy die Tastatur', async ({ page, isMobile }) => {
  await openApp(page)
  await page.getByRole('button', { name: 'Einträge suchen' }).click()
  const searchField = page.getByRole('searchbox')
  await searchField.fill('Rewe')
  await searchField.press('Enter')
  if (isMobile) await expect(searchField).not.toBeFocused()
  else await expect(searchField).toBeFocused()
  await expect(searchField).toHaveValue('Rewe')
})

test('Sichtbares Passwort wird von der Tastatur nicht verändert', async ({ page }) => {
  await page.goto(`http://localhost:${AUTH_PORT}/`)
  await page.getByRole('button', { name: 'Passwort anzeigen' }).click()
  const passwordField = page.locator('input[autocomplete$="password"]')
  await expect(passwordField).toHaveAttribute('type', 'text')
  await expect(passwordField).toHaveAttribute('autocapitalize', 'none')
  await expect(passwordField).toHaveAttribute('autocorrect', 'off')
})
