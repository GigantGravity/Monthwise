const euroFormatter = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })
const roundedEuroFormatter = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

export const formatMoney = (amount: number) => euroFormatter.format(amount)
export const formatMoneyRounded = (amount: number) => roundedEuroFormatter.format(amount)
export const formatPercent = (ratio: number) => `${Math.round(ratio * 100)} %`

/** Wandelt Eingaben wie "12,50", "12.5" oder "1.234,56 €" in eine Zahl um. Ungültig → null. */
export function parseAmount(input: string): number | null {
  let normalized = input.trim().replace(/\s|€/g, '')
  if (!normalized) return null
  if (normalized.includes(',')) normalized = normalized.replace(/\./g, '').replace(',', '.')
  const amount = Number(normalized)
  if (!Number.isFinite(amount) || amount < 0) return null
  return Math.round(amount * 100) / 100
}

/** Zahl → Text für ein Eingabefeld, z. B. 12.5 → "12,5" */
export const amountToInputText = (amount: number | null | undefined) => (amount == null ? '' : String(amount).replace('.', ','))
