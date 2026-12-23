import { useI18n } from '../../i18n/useI18n'
import { CurrencySelect } from '../../ui/CurrencySelect'
import type { LoadedStatement, ReadingOptions } from './BankImportDialog'

interface ReadingOptionFieldsProps {
  statement: LoadedStatement
  onChange: (options: ReadingOptions) => void
}

/** Rückfragen zur Datei. Sie erscheinen nur, wenn die Datei selbst keine Antwort gibt. */
export function ReadingOptionFields({ statement, onChange }: ReadingOptionFieldsProps) {
  const { t } = useI18n()
  const { currencyChoice, hasPositiveCharges } = statement
  const currentOptions: ReadingOptions = { currency: currencyChoice?.currency, hasPositiveCharges: hasPositiveCharges ?? undefined }

  return (
    <>
      {currencyChoice && (
        <div className="mt-2">
          <p className="mb-1 text-sm font-medium">{t.import.accountCurrency}</p>
          <CurrencySelect
            label={t.import.accountCurrency}
            value={currencyChoice.currency}
            options={currencyChoice.options}
            onChange={(currency) => onChange({ ...currentOptions, currency })}
          />
          <p className="text-muted mt-1 text-sm text-pretty">{t.import.currencyHint[currencyChoice.reason]}</p>
        </div>
      )}
      {hasPositiveCharges !== null && (
        <label className="mt-2 flex min-h-11 cursor-pointer items-start gap-3 py-2 text-sm">
          <input
            type="checkbox"
            checked={hasPositiveCharges}
            onChange={(event) => onChange({ ...currentOptions, hasPositiveCharges: event.target.checked })}
            className="h-5 w-5 shrink-0 accent-indigo-600"
          />
          <span>
            <span className="block font-medium">{t.import.positiveCharges}</span>
            <span className="text-muted block text-pretty">{t.import.positiveChargesHint}</span>
          </span>
        </label>
      )}
    </>
  )
}
