import { financeStore, usePrimaryCurrency } from '../../data/store'
import type { Currency } from '../../domain/currency'
import { useI18n } from '../../i18n/useI18n'
import { CurrencySelect } from '../../ui/CurrencySelect'

export function CurrencySection() {
  const { t } = useI18n()
  const primaryCurrency = usePrimaryCurrency()

  function changePrimaryCurrency(currency: Currency) {
    const { categories, savingsGoals } = financeStore.getState()
    const hasConvertedAmounts = savingsGoals.length > 0 || categories.some((category) => category.monthlyBudget)
    if (hasConvertedAmounts && !confirm(t.settings.confirmCurrency(t.currencyNames[currency]))) return
    void financeStore.setPrimaryCurrency(currency)
  }

  return (
    <section className="space-y-2 pb-4">
      <h2 className="font-semibold">{t.settings.primaryCurrency}</h2>
      <CurrencySelect label={t.settings.primaryCurrency} value={primaryCurrency} onChange={changePrimaryCurrency} />
      <p className="text-muted text-sm text-pretty">{t.settings.primaryCurrencyHint}</p>
    </section>
  )
}
