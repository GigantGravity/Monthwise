import { CURRENCIES, type Currency } from '../domain/currency'
import { useI18n } from '../i18n/useI18n'
import { Select } from './Select'

interface CurrencySelectProps {
  value: Currency
  onChange: (currency: Currency) => void
  label: string
  /** Nur das Kürzel zeigen, z. B. neben einem Betragsfeld */
  isCompact?: boolean
  options?: readonly Currency[]
}

export function CurrencySelect({ value, onChange, label, isCompact = false, options = CURRENCIES }: CurrencySelectProps) {
  const { t } = useI18n()
  return (
    <Select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value as Currency)}
      wrapperClassName={isCompact ? 'w-24 shrink-0' : ''}
      className={isCompact ? 'h-full font-semibold' : ''}
    >
      {options.map((currency) => (
        <option key={currency} value={currency}>
          {isCompact ? currency : `${t.currencyNames[currency]} (${currency})`}
        </option>
      ))}
    </Select>
  )
}
