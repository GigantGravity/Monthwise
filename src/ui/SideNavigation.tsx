import { useI18n } from '../i18n/useI18n'
import { APP_TABS, TabIcon, type NavigationProps } from './navigationTabs'
import { SyncStatusBadge } from './SyncStatusBadge'

/** Seitenleiste für große Bildschirme (unterhalb der Desktop-Breite ausgeblendet) */
export function SideNavigation({ activeTab, onTabChange, onAddEntry }: NavigationProps) {
  const { t } = useI18n()
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-black/5 bg-white px-4 py-6 lg:flex dark:border-white/10 dark:bg-slate-900">
      <div className="mb-8 flex items-center gap-3 px-2">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-9 w-9" />
        <span className="text-lg font-bold tracking-tight">Monthwise</span>
      </div>

      <button onClick={onAddEntry} className="btn-primary mb-6 w-full">
        <span className="text-xl leading-none">+</span> {t.navigation.addEntry}
      </button>

      <nav className="flex flex-col gap-1">
        {APP_TABS.map(({ id, desktopLabel, iconPath }) => {
          const isActive = id === activeTab
          return (
            <button
              key={id}
              onClick={() => onTabChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <TabIcon path={iconPath} isActive={isActive} />
              {t.navigation[desktopLabel]}
            </button>
          )
        })}
      </nav>

      <div className="mt-auto px-2">
        <SyncStatusBadge alwaysShowLabel />
      </div>
    </aside>
  )
}
