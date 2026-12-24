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

interface SwipeEnding {
  /** Der Finger ruht vor dem Loslassen, es zählt also nur die Strecke */
  isSlow?: boolean
  /** Das System bricht die Geste ab, z. B. weil ein Anruf kommt */
  isCancelled?: boolean
  /** Kurz vor dem Loslassen wieder ein Stück zurückwischen */
  isReversed?: boolean
  /** Nach dem Loslassen das noch gleitende Element auffangen und zurückziehen */
  isCaught?: boolean
}

/** Wischt mit dem Finger über ein Element (Strecke in Pixeln, negativ = nach links bzw. oben) */
export async function swipe(locator: Locator, deltaX: number, deltaY = 0, ending: SwipeEnding = {}) {
  // Alles in einem Schritt im Browser: Die Geschwindigkeit zählt mit und darf nicht von der Rechnerlast abhängen
  await locator.evaluate(
    async (element, { deltaX, deltaY, isSlow, isCancelled, isReversed, isCaught }) => {
      const wait = (duration: number) => new Promise((resolve) => setTimeout(resolve, duration))
      const box = element.getBoundingClientRect()
      const startX = box.x + box.width / 2
      const startY = box.y + Math.min(box.height / 2, 20)
      const dispatch = (type: string, progress: number) =>
        element.dispatchEvent(
          new PointerEvent(type, {
            pointerType: 'touch',
            pointerId: 1,
            isPrimary: true,
            bubbles: true,
            clientX: startX + deltaX * progress,
            clientY: startY + deltaY * progress,
          }),
        )
      const move = async (steps: number[]) => {
        for (const step of steps) {
          dispatch('pointermove', step)
          await wait(5)
        }
      }

      dispatch('pointerdown', 0)
      await move([0.25, 0.5, 0.75, 1])
      if (isSlow || isReversed) await wait(150)
      if (isReversed) await move([1, 0.9, 0.8])
      dispatch(isCancelled ? 'pointercancel' : 'pointerup', isReversed ? 0.8 : 1)
      if (!isCaught) return
      await wait(40)
      dispatch('pointerdown', 1)
      await move([0.75, 0.5, 0.25, 0, -0.5])
      dispatch('pointerup', -0.5)
    },
    { deltaX, deltaY, ...ending },
  )
}

/** Am Desktop direkt in der Seitenleiste, auf dem Handy unter „Mehr“ */
export async function openCategories(page: Page) {
  const sidebarEntry = page.getByRole('button', { name: 'Kategorien', exact: true })
  if (await sidebarEntry.isVisible()) return sidebarEntry.click()
  await page.getByRole('button', { name: 'Mehr' }).click()
  await page.getByRole('button', { name: /Kategorien & Budgets/ }).click()
}
