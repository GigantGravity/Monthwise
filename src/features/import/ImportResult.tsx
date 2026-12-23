import { usePrimaryCurrency } from '../../data/store'
import type { MonthKey } from '../../domain/date'
import { calculateTotals } from '../../domain/statistics'
import type { Transaction } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'

export type ImportedEntry = Pick<Transaction, 'id' | 'kind' | 'amount' | 'date'>

interface ImportResultProps {
  /** Mindestens einer, Beträge in der Primärwährung */
  entries: ImportedEntry[]
  onOpenMonth: (month: MonthKey) => void
  onUndo: () => void
}

/** Nach dem Import: was angekommen ist und in welchem Monat man es findet */
export function ImportResult({ entries, onOpenMonth, onUndo }: ImportResultProps) {
  const { t, formatMoney, formatMonthLabel } = useI18n()
  const currency = usePrimaryCurrency()
  const { expense, income } = calculateTotals(entries)
  const months = [...new Set(entries.map((entry) => entry.date.slice(0, 7)))].sort()
  const [firstMonth, lastMonth] = [months[0], months[months.length - 1]]

  return (
    <div className="space-y-5 pb-2">
      <div>
        <p role="status" className="font-medium">
          {t.import.success(entries.length)}
        </p>
        <p className="text-muted text-sm">
          {firstMonth === lastMonth
            ? formatMonthLabel(lastMonth)
            : t.import.period(formatMonthLabel(firstMonth), formatMonthLabel(lastMonth))}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-4">
        <Total label={t.common.expenses} value={formatMoney(expense, currency)} />
        <Total label={t.common.incomes} value={formatMoney(income, currency)} />
      </dl>
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <button onClick={() => onOpenMonth(lastMonth)} className="btn-primary sm:flex-1">
          {t.import.openMonth(formatMonthLabel(lastMonth))}
        </button>
        <button onClick={onUndo} className="btn-ghost">
          {t.import.undo}
        </button>
      </div>
    </div>
  )
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted text-sm">{label}</dt>
      <dd className="text-xl font-bold tabular-nums">{value}</dd>
    </div>
  )
}
