import { useEffect, useState } from 'react'
import { isOpenedByPasswordResetLink } from '../data/auth'
import { LOCAL_CACHE_ID } from '../data/financeStore'
import { isLocalModeChosen, setLocalModeChosen } from '../data/localMode'
import { financeStore, useFinanceState } from '../data/store'
import { supabaseClient } from '../data/supabaseClient'
import { SupabaseRepository } from '../data/supabaseRepository'
import { getCurrentMonthKey, type MonthKey } from '../domain/date'
import type { Transaction } from '../domain/types'
import { AuthScreen } from '../features/auth/AuthScreen'
import { NewPasswordScreen } from '../features/auth/NewPasswordScreen'
import { useSession } from '../features/auth/useSession'
import { CategoriesView } from '../features/categories/CategoriesView'
import { SavingsGoalsView } from '../features/goals/SavingsGoalsView'
import { MonthView } from '../features/month/MonthView'
import { EMPTY_SEARCH_FILTERS } from '../features/search/searchFilters'
import { SearchView } from '../features/search/SearchView'
import { SettingsView } from '../features/settings/SettingsView'
import { TransactionForm } from '../features/transactions/TransactionForm'
import { UndoDeletionToast } from '../features/transactions/UndoDeletionToast'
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
  const [isLocalMode, setIsLocalMode] = useState(isLocalModeChosen)
  const [isPasswordResetOpen, setIsPasswordResetOpen] = useState(isOpenedByPasswordResetLink)

  function chooseLocalMode(isChosen: boolean) {
    setLocalModeChosen(isChosen)
    setIsLocalMode(isChosen)
  }

  // Datenbestand nur bei An-/Abmeldung bzw. Nutzerwechsel neu laden
  useEffect(() => {
    if (!isSessionKnown) return
    const repository = supabaseClient && userId ? new SupabaseRepository(supabaseClient, userId) : null
    void financeStore.start(repository, userId ?? LOCAL_CACHE_ID)
    return () => financeStore.stop()
  }, [isSessionKnown, userId])

  if (!isSessionKnown) return <LoadingScreen />
  if (session && isPasswordResetOpen)
    return <NewPasswordScreen email={session.user.email ?? ''} onDone={() => setIsPasswordResetOpen(false)} />
  if (supabaseClient && !session && !isLocalMode) return <AuthScreen onUseWithoutAccount={() => chooseLocalMode(true)} />
  if (!isLoaded) return <LoadingScreen />
  return <MainLayout email={session?.user.email ?? null} onSignInRequested={() => chooseLocalMode(false)} />
}

interface MainLayoutProps {
  email: string | null
  /** Aus dem Modus ohne Konto zur Anmeldung wechseln */
  onSignInRequested: () => void
}

function MainLayout({ email, onSignInRequested }: MainLayoutProps) {
  const [activeTab, setActiveTab] = useState<AppTab>('month')
  const [displayedMonth, setDisplayedMonth] = useState(getCurrentMonthKey)
  const [editedTransaction, setEditedTransaction] = useState<Partial<Transaction> | null>(null)
  // Hier statt im Verlauf, damit die Wahl beim Wechseln der Ansicht erhalten bleibt
  const [trendRange, setTrendRange] = useState(12)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  // Bleibt beim Wechsel in einen anderen Bereich erhalten, erst „Suche schließen“ verwirft sie
  const [searchFilters, setSearchFilters] = useState(EMPTY_SEARCH_FILTERS)

  function changeTab(tab: AppTab) {
    setIsSearchOpen(false)
    setActiveTab(tab)
  }

  function closeSearch() {
    setIsSearchOpen(false)
    setSearchFilters(EMPTY_SEARCH_FILTERS)
  }

  function openMonth(month: MonthKey) {
    setDisplayedMonth(month)
    changeTab('month')
  }

  const navigation = { activeTab, onTabChange: changeTab, onAddEntry: () => setEditedTransaction({}) }

  return (
    <div className="group/app min-h-dvh lg:flex">
      <SideNavigation {...navigation} />
      {/* overflow-x-clip: beim Wischen gleitet der Monat seitlich hinaus */}
      <main className="safe-top mx-auto w-full max-w-2xl overflow-x-clip px-4 pb-32 lg:max-w-6xl lg:px-10 lg:pb-12 lg:pt-8">
        {isSearchOpen ? (
          <SearchView
            filters={searchFilters}
            onFiltersChange={setSearchFilters}
            onClose={closeSearch}
            onEditTransaction={setEditedTransaction}
          />
        ) : (
          <>
            {activeTab === 'month' && (
              <MonthView
                month={displayedMonth}
                onMonthChange={setDisplayedMonth}
                onEditTransaction={setEditedTransaction}
                onOpenSearch={() => setIsSearchOpen(true)}
                onAddEntry={navigation.onAddEntry}
              />
            )}
            {activeTab === 'trend' && (
              <TrendView
                rangeInMonths={trendRange}
                onRangeChange={setTrendRange}
                onAddEntry={navigation.onAddEntry}
                onOpenMonth={openMonth}
              />
            )}
            {activeTab === 'categories' && <CategoriesView month={displayedMonth} onBack={() => changeTab('settings')} />}
            {activeTab === 'goals' && <SavingsGoalsView onEditTransaction={setEditedTransaction} />}
            {activeTab === 'settings' && (
              <SettingsView
                email={email}
                onSignInRequested={onSignInRequested}
                onOpenCategories={() => changeTab('categories')}
                onOpenMonth={openMonth}
              />
            )}
          </>
        )}
      </main>
      <BottomNavigation {...navigation} />
      <UndoDeletionToast />
      {editedTransaction && (
        <TransactionForm transaction={editedTransaction} displayedMonth={displayedMonth} onClose={() => setEditedTransaction(null)} />
      )}
    </div>
  )
}
