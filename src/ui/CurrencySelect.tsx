import { CURRENCIES, type Currency } from '../domain/currency'
import { useI18n } from '../i18n/useI18n'

interface CurrencySelectProps {
  value: Currency
  onChange: (currency: Currency) => void
  label: string
  /** Nur das Kürzel zeigen, z. B. neben einem Betragsfeld */
  isCompact?: boolean
}

export function CurrencySelect({ value, onChange, label, isCompact = false }: CurrencySelectProps) {
  const { t } = useI18n()
  return (
    <span className={`relative block ${isCompact ? 'w-24 shrink-0' : ''}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value as Currency)}
        className={`field pr-9! ${isCompact ? 'h-full font-semibold' : ''}`}
      >
        {CURRENCIES.map((currency) => (
          <option key={currency} value={currency}>
            {isCompact ? currency : `${t.currencyNames[currency]} (${currency})`}
          </option>
        ))}
      </select>
      <svg
        viewBox="0 0 24 24"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </span>
  )
}
