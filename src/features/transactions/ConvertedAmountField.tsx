import type { Currency } from '../../domain/currency'
import { formatShortDate } from '../../domain/date'
import type { DatedRate } from '../../domain/exchangeRates'
import { formatRate } from '../../domain/money'

interface ConvertedAmountFieldProps {
  from: Currency
  to: Currency
  exchangeRate: DatedRate
  value: string
  /** Betrag weicht vom Tageskurs ab, z. B. weil er vom Kontoauszug übernommen wurde */
  isCorrected: boolean
  onChange: (value: string) => void
  onReset: () => void
}

/** Umgerechneter Betrag eines Eintrags in Fremdwährung. Korrigierbar, weil Banken mit eigenem Kurs und Gebühren rechnen. */
export function ConvertedAmountField({ from, to, exchangeRate, value, isCorrected, onChange, onReset }: ConvertedAmountFieldProps) {
  return (
    <div>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-500">Umgerechnet in {to}</span>
        <input
          className="field"
          inputMode="decimal"
          placeholder="0,00"
          aria-describedby="exchange-rate-hint"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      <p id="exchange-rate-hint" className="mt-1 text-xs text-slate-500">
        {isCorrected
          ? 'Weicht vom Tageskurs ab, z. B. weil deine Bank anders gerechnet hat.'
          : `Kurs vom ${formatShortDate(exchangeRate.date)}: 1 ${from} = ${formatRate(exchangeRate.rate)} ${to}. Hat deine Bank anders gerechnet, passe den Betrag an.`}
      </p>
      {isCorrected && (
        <button type="button" onClick={onReset} className="mt-1 text-sm font-medium text-indigo-600 dark:text-indigo-400">
          Tageskurs verwenden
        </button>
      )}
    </div>
  )
}
