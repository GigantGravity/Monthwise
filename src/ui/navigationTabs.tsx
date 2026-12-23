import type { Translations } from '../i18n/de'

export type AppTab = 'month' | 'trend' | 'goals' | 'categories' | 'settings'

interface TabDefinition {
  id: AppTab
  mobileLabel: keyof Translations['navigation']
  desktopLabel: keyof Translations['navigation']
  iconPath: string
  /** Auf dem Handy nicht in der Tab-Leiste, sondern über diesen Tab erreichbar (damit die Leiste nicht zu eng wird) */
  mobileParent?: AppTab
}

const GEAR_ICON =
  'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.4 7.4 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.4 7.4 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z'

export const APP_TABS: TabDefinition[] = [
  {
    id: 'month',
    mobileLabel: 'month',
    desktopLabel: 'monthOverview',
    iconPath: 'M3 10h18M7 3v4m10-4v4M5 6h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z',
  },
  { id: 'trend', mobileLabel: 'trend', desktopLabel: 'trend', iconPath: 'M4 20V10m6 10V4m6 16v-7m6 7H2' },
  {
    id: 'goals',
    mobileLabel: 'goals',
    desktopLabel: 'savingsGoals',
    // Zielscheibe
    iconPath: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-4a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0-4a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
  },
  {
    id: 'categories',
    mobileLabel: 'categories',
    desktopLabel: 'categories',
    iconPath: 'M4 6h6v6H4zM14 6h6v6h-6zM4 16h6v4H4zM14 16h6v4h-6z',
    mobileParent: 'settings',
  },
  { id: 'settings', mobileLabel: 'more', desktopLabel: 'settings', iconPath: GEAR_ICON },
]

export function TabIcon({ path, isActive }: { path: string; isActive: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={isActive ? 2.2 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={path} />
    </svg>
  )
}

export interface NavigationProps {
  activeTab: AppTab
  onTabChange: (tab: AppTab) => void
  onAddEntry: () => void
}
