import { useI18n } from '../i18n/useI18n'
import { APP_TABS, TabIcon, type NavigationProps } from './navigationTabs'

/** Tab-Leiste am unteren Rand für Smartphones (ab Desktop-Breite ausgeblendet) */
export function BottomNavigation({ activeTab, onTabChange, onAddEntry }: NavigationProps) {
  const { t } = useI18n()
  const mobileTabs = APP_TABS.filter((tab) => !tab.mobileParent)
  const [firstHalf, secondHalf] = [mobileTabs.slice(0, 2), mobileTabs.slice(2)]
  // Unterseiten wie „Kategorien“ markieren ihren Tab in der Leiste („Mehr“)
  const activeMobileTab = APP_TABS.find((tab) => tab.id === activeTab)?.mobileParent ?? activeTab
  const renderTab = ({ id, mobileLabel, iconPath }: (typeof APP_TABS)[number]) => {
    const isActive = id === activeMobileTab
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
        {t.navigation[mobileLabel]}
      </button>
    )
  }

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/80 pt-2 backdrop-blur-xl lg:hidden dark:border-white/10 dark:bg-slate-950/80">
      <div className="mx-auto flex max-w-2xl items-center px-2">
        {firstHalf.map(renderTab)}
        <div className="flex flex-1 justify-center">
          <button
            onClick={onAddEntry}
            aria-label={t.navigation.addEntry}
            className="-mt-7 grid h-14 w-14 place-items-center rounded-2xl bg-indigo-600 text-3xl font-light text-white shadow-lg shadow-indigo-600/30 transition active:scale-95"
          >
            +
          </button>
        </div>
        {secondHalf.map(renderTab)}
      </div>
    </nav>
  )
}
