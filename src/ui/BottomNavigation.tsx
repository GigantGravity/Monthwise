import { APP_TABS, TabIcon, type NavigationProps } from './navigationTabs'

/** Tab-Leiste am unteren Rand für Smartphones (ab Desktop-Breite ausgeblendet) */
export function BottomNavigation({ activeTab, onTabChange, onAddEntry }: NavigationProps) {
  const [firstHalf, secondHalf] = [APP_TABS.slice(0, 2), APP_TABS.slice(2)]
  const renderTab = ({ id, mobileLabel, iconPath }: (typeof APP_TABS)[number]) => {
    const isActive = id === activeTab
    return (
      <button
        key={id}
        onClick={() => onTabChange(id)}
        aria-current={isActive ? 'page' : undefined}
        className={`flex min-w-0 flex-1 flex-col items-center gap-1 py-1 text-[11px] font-medium transition ${
          isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
        }`}
      >
        <TabIcon path={iconPath} isActive={isActive} />
        {mobileLabel}
      </button>
    )
  }

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/80 pt-2 backdrop-blur-xl lg:hidden dark:border-white/10 dark:bg-slate-950/80">
      {/* Beide Hälften gleich breit, damit der Plus-Knopf mittig bleibt, auch bei ungerader Tab-Zahl */}
      <div className="mx-auto flex max-w-2xl items-center px-1">
        <div className="flex flex-1">{firstHalf.map(renderTab)}</div>
        <div className="flex w-16 shrink-0 justify-center">
          <button
            onClick={onAddEntry}
            aria-label="Eintrag hinzufügen"
            className="-mt-7 grid h-14 w-14 place-items-center rounded-2xl bg-indigo-600 text-3xl font-light text-white shadow-lg shadow-indigo-600/30 transition active:scale-95"
          >
            +
          </button>
        </div>
        <div className="flex flex-1">{secondHalf.map(renderTab)}</div>
      </div>
    </nav>
  )
}
