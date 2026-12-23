import type { ReactNode } from 'react'
import { calculateAxisMax } from '../../domain/trend'
import type { MonthKey } from '../../domain/date'
import { usePrimaryCurrency } from '../../data/store'
import { useI18n } from '../../i18n/useI18n'

/** So viele Monatsnamen passen nebeneinander */
const MAX_LABELS = { mobile: 6, desktop: 12 }

export interface MonthColumn {
  month: MonthKey
  /** Von unten nach oben gestapelt */
  segments: Array<{ id: string; color: string; amount: number }>
  expense: number
  /** null = wird nicht gezeigt (z. B. bei einer einzelnen Kategorie) */
  income: number | null
}

interface MonthlyChartProps {
  label: string
  columns: MonthColumn[]
  selectedMonth: MonthKey
  onSelectMonth: (month: MonthKey) => void
}

/** Ein Balken je Monat. Jeder Monat ist ein Radio-Knopf, damit Pfeiltasten und Screenreader ohne Zusatzcode funktionieren. */
export function MonthlyChart({ label, columns, selectedMonth, onSelectMonth }: MonthlyChartProps) {
  const { formatMoneyRounded } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const axisMax = calculateAxisMax(Math.max(...columns.map(({ expense, income }) => Math.max(expense, income ?? 0))))

  return (
    <div className="flex gap-2">
      <div
        aria-hidden
        className="text-muted -my-1.5 flex h-51 flex-col justify-between text-right text-[11px] leading-3 tabular-nums lg:h-83"
      >
        {[axisMax, axisMax / 2, 0].map((amount) => (
          <span key={amount}>{formatMoneyRounded(amount, primaryCurrency)}</span>
        ))}
      </div>
      <div className="relative min-w-0 flex-1">
        <div aria-hidden className="absolute inset-x-0 top-0 flex h-48 flex-col justify-between lg:h-80">
          {[1, 0.5, 0].map((position) => (
            <span key={position} className="border-t border-slate-200 dark:border-slate-800" />
          ))}
        </div>
        <div role="radiogroup" aria-label={label} className="relative flex">
          {columns.map((column, index) => (
            <Column
              key={column.month}
              column={column}
              axisMax={axisMax}
              isSelected={column.month === selectedMonth}
              onSelect={() => onSelectMonth(column.month)}
              axisLabel={<AxisLabel month={column.month} index={index} count={columns.length} />}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

interface ColumnProps {
  column: MonthColumn
  axisMax: number
  isSelected: boolean
  onSelect: () => void
  axisLabel: ReactNode
}

function Column({ column, axisMax, isSelected, onSelect, axisLabel }: ColumnProps) {
  const { t, formatMoney, formatMonthLabel } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const { month, segments, expense, income } = column
  const toPercent = (amount: number) => `${(amount / axisMax) * 100}%`
  return (
    <label className="relative min-w-0 flex-1 cursor-pointer rounded-lg outline-offset-1 outline-indigo-500 hover:bg-slate-500/5 has-checked:bg-slate-500/15 has-focus-visible:outline-2">
      <input
        type="radio"
        name="trend-month"
        className="sr-only"
        checked={isSelected}
        onChange={onSelect}
        aria-label={t.trend.monthValues(
          formatMonthLabel(month),
          formatMoney(expense, primaryCurrency),
          income === null ? null : formatMoney(income, primaryCurrency),
        )}
      />
      <span aria-hidden className="relative block h-48 lg:h-80">
        <span
          className="absolute inset-x-[15%] bottom-0 mx-auto flex max-w-9 flex-col-reverse overflow-hidden rounded-t-md"
          style={{ height: toPercent(expense) }}
        >
          {segments.map(({ id, color, amount }) => (
            // Feine Trennlinie in der Kartenfarbe, damit sich ähnliche Töne nicht berühren
            <span
              key={id}
              className="min-h-0 border-t border-white last:border-t-0 dark:border-slate-900"
              style={{ background: color, flex: `${amount} 0 0px` }}
            />
          ))}
        </span>
        {income !== null && income > 0 && (
          <span className="absolute inset-x-0 h-0.5 bg-emerald-600 dark:bg-emerald-400" style={{ bottom: toPercent(income) }} />
        )}
      </span>
      {axisLabel}
    </label>
  )
}

function AxisLabel({ month, index, count }: { month: MonthKey; index: number; count: number }) {
  const { formatShortMonthLabel } = useI18n()
  const [year, monthNumber] = month.split('-').map(Number)
  // Vom neuesten Monat aus gezählt, damit dieser immer einen Namen hat
  const isShownWith = (maxLabels: number) => (count - 1 - index) % Math.ceil(count / maxLabels) === 0
  const visibility = isShownWith(MAX_LABELS.mobile) ? '' : isShownWith(MAX_LABELS.desktop) ? 'invisible lg:visible' : 'invisible'
  // Das Jahr steht am Januar und am ersten Monat, dort aber nur mit genug Abstand zum nächsten Januar
  const isYearShown = monthNumber === 1 || (index === 0 && monthNumber <= 9)
  return (
    <span aria-hidden className="text-muted relative block h-9 text-[11px] leading-4">
      <span className={`absolute left-1/2 top-1 -translate-x-1/2 ${visibility}`}>{formatShortMonthLabel(month)}</span>
      {isYearShown && <span className="absolute left-1/2 top-5 -translate-x-1/2 font-semibold">{year}</span>}
    </span>
  )
}
