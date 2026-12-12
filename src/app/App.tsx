import { useEffect, useState } from 'react'
import { financeStore, useFinanceState } from '../data/store'
import { supabaseClient } from '../data/supabaseClient'
import { SupabaseRepository } from '../data/supabaseRepository'
import { getCurrentMonthKey } from '../domain/date'
import type { Transaction } from '../domain/types'
import { AuthScreen } from '../features/auth/AuthScreen'
import { useSession } from '../features/auth/useSession'
import { CategoriesView } from '../features/categories/CategoriesView'
import { MonthView } from '../features/month/MonthView'
import { SettingsView } from '../features/settings/SettingsView'
import { TransactionForm } from '../features/transactions/TransactionForm'
import { TrendView } from '../features/trend/TrendView'
import { BottomNavigation } from '../ui/BottomNavigation'
import type { AppTab } from '../ui/navigationTabs'
import { SideNavigation } from '../ui/SideNavigation'
import { LoadingScreen } from '../ui/LoadingScreen'

export function App() {
  const session = useSession()
  const userId = session?.user.id ?? null
  const isSessionKnown = session !== undefined
  const isLoaded = useFinanceState((state) => state.isLoaded)

  // Datenbestand nur bei An-/Abmeldung bzw. Nutzerwechsel neu laden
  useEffect(() => {
    if (!isSessionKnown) return
    const repository = supabaseClient && userId ? new SupabaseRepository(supabaseClient, userId) : null
    void financeStore.start(repository, userId ?? 'local')
    return () => financeStore.stop()
  }, [isSessionKnown, userId])

  if (!isSessionKnown) return <LoadingScreen />
  if (supabaseClient && !session) return <AuthScreen />
  if (!isLoaded) return <LoadingScreen />
  return <MainLayout email={session?.user.email ?? null} />
}

function MainLayout({ email }: { email: string | null }) {
  const [activeTab, setActiveTab] = useState<AppTab>('month')
  const [displayedMonth, setDisplayedMonth] = useState(getCurrentMonthKey)
  const [editedTransaction, setEditedTransaction] = useState<Partial<Transaction> | null>(null)

  const navigation = { activeTab, onTabChange: setActiveTab, onAddEntry: () => setEditedTransaction({}) }

  return (
    <div className="min-h-dvh lg:flex">
      <SideNavigation {...navigation} />
      <main className="safe-top mx-auto w-full max-w-2xl px-4 pb-32 lg:max-w-6xl lg:px-10 lg:pb-12 lg:pt-8">
        {activeTab === 'month' && (
          <MonthView month={displayedMonth} onMonthChange={setDisplayedMonth} onEditTransaction={setEditedTransaction} />
        )}
        {activeTab === 'trend' && (
          <TrendView
            onSelectMonth={(month) => {
              setDisplayedMonth(month)
              setActiveTab('month')
            }}
          />
        )}
        {activeTab === 'categories' && <CategoriesView month={displayedMonth} />}
        {activeTab === 'settings' && <SettingsView email={email} />}
      </main>
      <BottomNavigation {...navigation} />
      {editedTransaction && (
        <TransactionForm transaction={editedTransaction} displayedMonth={displayedMonth} onClose={() => setEditedTransaction(null)} />
      )}
    </div>
  )
}
