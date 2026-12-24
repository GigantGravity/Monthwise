import { expect, test } from '@playwright/test'
import { openApp } from './helpers'

test('Darstellung lässt sich umschalten und bleibt nach dem Neuladen erhalten', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await openApp(page)
  const html = page.locator('html')
  await expect(html).not.toHaveClass(/dark/)

  await page.getByRole('button', { name: /^(Mehr|Einstellungen)$/ }).click()
  await page.getByRole('radio', { name: 'Dunkel' }).click()
  await expect(html).toHaveClass(/dark/)

  await page.reload()
  await expect(html).toHaveClass(/dark/)

  await page.getByRole('button', { name: /^(Mehr|Einstellungen)$/ }).click()
  await page.getByRole('region', { name: 'Darstellung' }).getByRole('radio', { name: 'System' }).click()
  await expect(html).not.toHaveClass(/dark/)
})

test('Wechselt das Gerät die Darstellung, zieht die offene App mit, außer man hat selbst gewählt', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await openApp(page)
  const html = page.locator('html')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(html).toHaveClass(/dark/)

  await page.getByRole('button', { name: /^(Mehr|Einstellungen)$/ }).click()
  await page.getByRole('radio', { name: 'Dunkel' }).click()
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(html).toHaveClass(/dark/)
})
