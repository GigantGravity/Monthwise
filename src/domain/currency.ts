/** Unterstützte Währungen. Neue Währungen auch in supabase/schema.sql und scripts/update-exchange-rates.mjs ergänzen. */
export const CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF'] as const
export type Currency = (typeof CURRENCIES)[number]

/** Bis zur Einführung der Währungen waren alle Beträge in Euro */
export const DEFAULT_CURRENCY: Currency = 'EUR'

export interface Money {
  amount: number
  currency: Currency
}
