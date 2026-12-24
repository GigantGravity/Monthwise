import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import { OTHER_CATEGORIES_COLOR } from '../../domain/categoryColors'
import type { CategorySummary } from '../../domain/statistics'
import { getCategoryColor } from '../../ui/CategoryIcon'

const OTHERS_ID = 'others'
/** Darunter ist ein Stück schmaler als seine Rundung und würde zu einem schiefen Strich */
const TINY_SHARE = 0.015

interface SpendingRingProps {
  label: string
  /** Betrag in der Mitte des Rings */
  amount: string
  summaries: CategorySummary[]
  /** Summe der zusammengefassten kleinen Kategorien, 0 = keine */
  othersTotal: number
  openCategoryKey: string | null
  onToggleCategory: (categoryKey: string) => void
  onToggleOthers: () => void
}

/** Ring wie im App-Icon: Monatssumme in der Mitte, außen die Anteile der Kategorien */
export function SpendingRing({
  label,
  amount,
  summaries,
  othersTotal,
  openCategoryKey,
  onToggleCategory,
  onToggleOthers,
}: SpendingRingProps) {
  const parts = summaries.map(({ id, total, category }) => ({ id, total, color: getCategoryColor(category) }))
  if (othersTotal > 0) parts.push({ id: OTHERS_ID, total: othersTotal, color: OTHER_CATEGORIES_COLOR })

  const overallTotal = parts.reduce((sum, part) => sum + part.total, 0)
  const isTiny = (part: { total: number }) => part.total / overallTotal < TINY_SHARE
  const slices = parts.map((part) => ({ ...part, cornerRadius: parts.length === 1 ? 0 : isTiny(part) ? 1 : 8 }))

  return (
    <div className="@container relative aspect-square w-44 max-w-full shrink-0">
      {slices.length === 0 ? (
        <div className="h-full w-full rounded-full border-[20px] border-slate-100 dark:border-slate-800" />
      ) : (
        // Die Kategorienliste darunter zeigt dieselben Zahlen als Text und ist per Tastatur bedienbar
        <div aria-hidden className="h-full w-full">
          <ResponsiveContainer>
            <PieChart accessibilityLayer={false} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <Pie
                data={slices}
                dataKey="total"
                innerRadius="77%"
                outerRadius="100%"
                startAngle={90}
                endAngle={-270}
                paddingAngle={slices.length > 1 ? 3 : 0}
                minAngle={slices.some(isTiny) ? 2 : 0}
                stroke="none"
                rootTabIndex={-1}
                isAnimationActive={false}
                onClick={(_slice, index) => (slices[index].id === OTHERS_ID ? onToggleOthers() : onToggleCategory(slices[index].id))}
              >
                {slices.map((slice) => (
                  <Cell
                    key={slice.id}
                    fill={slice.color}
                    opacity={openCategoryKey && openCategoryKey !== slice.id ? 0.3 : 1}
                    className="cursor-pointer outline-none"
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className="text-muted text-xs">{label}</p>
        {/* Lange Beträge (z. B. "123.456,78 €") müssen in den Ring passen, auch bei sehr großer Schrift */}
        <p
          className={`font-bold tracking-tight tabular-nums ${amount.length > 11 ? 'text-[min(1rem,9.1cqw)]' : 'text-[min(1.25rem,11.4cqw)]'}`}
          data-testid="month-expense-total"
        >
          {amount}
        </p>
      </div>
    </div>
  )
}
