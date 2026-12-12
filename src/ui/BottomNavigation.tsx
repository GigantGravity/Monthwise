export type AppTab = 'month' | 'trend' | 'categories' | 'settings'

const TAB_ICONS: Record<AppTab, string> = {
  month: 'M3 10h18M7 3v4m10-4v4M5 6h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z',
  trend: 'M4 20V10m6 10V4m6 16v-7m6 7H2',
  categories: 'M4 6h6v6H4zM14 6h6v6h-6zM4 16h6v4H4zM14 16h6v4h-6z',
  settings: 'M5 12h.01M12 12h.01M19 12h.01',
}
const TAB_LABELS: Record<AppTab, string> = { month: 'Monat', trend: 'Verlauf', categories: 'Kategorien', settings: 'Mehr' }

interface BottomNavigationProps {
  activeTab: AppTab
  onTabChange: (tab: AppTab) => void
  onAddEntry: () => void
}

export function BottomNavigation({ activeTab, onTabChange, onAddEntry }: BottomNavigationProps) {
  const renderTab = (tab: AppTab) => {
    const isActive = tab === activeTab
    return (
      <button
        onClick={() => onTabChange(tab)}
        aria-current={isActive ? 'page' : undefined}
        className={`flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-medium transition ${
          isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth={tab === 'settings' ? 3 : isActive ? 2.2 : 1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d={TAB_ICONS[tab]} />
        </svg>
        {TAB_LABELS[tab]}
      </button>
    )
  }

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/80 pt-2 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/80">
      <div className="mx-auto flex max-w-2xl items-center px-2">
        {renderTab('month')}
        {renderTab('trend')}
        <div className="flex flex-1 justify-center">
          <button
            onClick={onAddEntry}
            aria-label="Eintrag hinzufügen"
            className="-mt-7 grid h-14 w-14 place-items-center rounded-2xl bg-indigo-600 text-3xl font-light text-white shadow-lg shadow-indigo-600/30 transition active:scale-95"
          >
            +
          </button>
        </div>
        {renderTab('categories')}
        {renderTab('settings')}
      </div>
    </nav>
  )
}
