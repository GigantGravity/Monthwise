import { financeStore, usePrimaryCurrency } from '../../data/store'
import { CURRENCY_NAMES, type Currency } from '../../domain/currency'
import { CurrencySelect } from '../../ui/CurrencySelect'

function changePrimaryCurrency(currency: Currency) {
  const { categories, savingsGoals } = financeStore.getState()
  const hasConvertedAmounts = savingsGoals.length > 0 || categories.some((category) => category.monthlyBudget)
  if (
    hasConvertedAmounts &&
    !confirm(`Zu ${CURRENCY_NAMES[currency]} wechseln? Deine Budgets und Sparziele werden zum aktuellen Kurs umgerechnet und gerundet.`)
  )
    return
  void financeStore.setPrimaryCurrency(currency)
}

export function CurrencySection() {
  const primaryCurrency = usePrimaryCurrency()
  return (
    <section className="card space-y-3">
      <h2 className="font-semibold">Primärwährung</h2>
      <CurrencySelect label="Primärwährung" value={primaryCurrency} onChange={changePrimaryCurrency} />
      <p className="text-sm text-slate-500">
        In dieser Währung rechnet die App. Einträge in anderen Währungen werden mit dem Kurs ihres Tages umgerechnet. Quelle der Kurse:
        Europäische Zentralbank.
      </p>
    </section>
  )
}
