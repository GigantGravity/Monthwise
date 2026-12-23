import { useSyncExternalStore } from 'react'
import { getPrimaryCurrency } from '../domain/primaryCurrency'
import { FinanceStore, type FinanceState } from './financeStore'

/** Die eine Instanz für die App */
export const financeStore = new FinanceStore(window.localStorage)

export function useFinanceState<T>(select: (state: FinanceState) => T): T {
  return select(useSyncExternalStore(financeStore.subscribe, financeStore.getState))
}

export const usePrimaryCurrency = () => useFinanceState((state) => getPrimaryCurrency(state.userSettings))

/** iOS pausiert Web-Apps im Hintergrund: beim Zurückkehren und bei neuer Verbindung abgleichen */
export function synchronizeOnResume(store: FinanceStore) {
  window.addEventListener('online', store.synchronize)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void store.synchronize()
  })
}
