/** Unterstützte Währungen. Neue Währungen auch in supabase/schema.sql und scripts/update-exchange-rates.mjs ergänzen. */
export const CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF'] as const
export type Currency = (typeof CURRENCIES)[number]

/** Bis zur Einführung der Währungen waren alle Beträge in Euro */
export const DEFAULT_CURRENCY: Currency = 'EUR'

export const CURRENCY_NAMES: Record<Currency, string> = {
  EUR: 'Euro',
  USD: 'US-Dollar',
  GBP: 'Britisches Pfund',
  CHF: 'Schweizer Franken',
}

export interface Money {
  amount: number
  currency: Currency
}
