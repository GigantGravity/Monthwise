import { usePrimaryCurrency } from '../../data/store'
import type { TransactionSearchCriteria } from '../../domain/transactionSearch'
import { useI18n } from '../../i18n/useI18n'
import { LabeledField } from '../../ui/LabeledField'
import type { SearchFilters } from './searchFilters'

interface SearchFilterFieldsProps {
  filters: SearchFilters
  criteria: TransactionSearchCriteria
  onChange: (changes: Partial<SearchFilters>) => void
}

/** Genauer Zeitraum und Betragsspanne */
export function SearchFilterFields({ filters, criteria, onChange }: SearchFilterFieldsProps) {
  const { t } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const { fromDate, toDate, minAmountText, maxAmountText } = filters
  const { minAmount, maxAmount } = criteria

  function findAmountError(text: string, amount: number | null) {
    return text.trim() && amount === null ? t.common.invalidAmount : undefined
  }
  const areDatesReversed = fromDate !== '' && toDate !== '' && toDate < fromDate
  const areAmountsReversed = minAmount !== null && maxAmount !== null && maxAmount < minAmount

  return (
    <div className="grid grid-cols-2 gap-3">
      <LabeledField label={t.search.from} type="date" value={fromDate} onChange={(value) => onChange({ fromDate: value })} />
      <LabeledField
        label={t.search.to}
        type="date"
        value={toDate}
        onChange={(value) => onChange({ toDate: value })}
        error={areDatesReversed ? t.search.datesReversed : undefined}
      />
      <LabeledField
        label={t.search.minAmount(primaryCurrency)}
        inputMode="decimal"
        placeholder={t.common.zeroAmount}
        value={minAmountText}
        onChange={(value) => onChange({ minAmountText: value })}
        error={findAmountError(minAmountText, minAmount)}
      />
      <LabeledField
        label={t.search.maxAmount(primaryCurrency)}
        inputMode="decimal"
        placeholder={t.search.anyAmount}
        value={maxAmountText}
        onChange={(value) => onChange({ maxAmountText: value })}
        error={areAmountsReversed ? t.search.amountsReversed : findAmountError(maxAmountText, maxAmount)}
      />
    </div>
  )
}
