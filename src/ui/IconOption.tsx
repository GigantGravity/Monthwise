import { useI18n } from '../i18n/useI18n'
import { CategoryIcon } from './CategoryIcon'

interface IconOptionProps {
  icon: string
  isSelected: boolean
  onSelect: () => void
}

/** Ein Symbol in einer Auswahl (`radiogroup`) */
export function IconOption({ icon, isSelected, onSelect }: IconOptionProps) {
  const { t } = useI18n()
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      aria-label={t.icons[icon]}
      title={t.icons[icon]}
      onClick={onSelect}
      className={`grid h-12 w-12 place-items-center rounded-xl ${
        isSelected ? 'bg-indigo-100 ring-2 ring-indigo-500 dark:bg-indigo-500/20' : 'bg-slate-50 dark:bg-slate-800'
      }`}
    >
      <CategoryIcon category={{ icon }} size="small" />
    </button>
  )
}
