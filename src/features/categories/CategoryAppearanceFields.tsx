import { CATEGORY_COLORS } from '../../domain/categoryColors'
import { CATEGORY_ICON_GROUPS } from '../../domain/categoryIcons'
import { useI18n } from '../../i18n/useI18n'
import { IconOption } from '../../ui/IconOption'

interface CategoryAppearanceFieldsProps {
  icon: string
  onIconChange: (icon: string) => void
  color: string
  onColorChange: (color: string) => void
  usedColors: Set<string>
}

/** Farbe und Symbol einer Kategorie auswählen */
export function CategoryAppearanceFields({ icon, onIconChange, color, onColorChange, usedColors }: CategoryAppearanceFieldsProps) {
  const { t } = useI18n()
  return (
    <div className="space-y-4">
      <div className="-mx-1.5 flex flex-wrap" role="radiogroup" aria-label={t.common.color}>
        {CATEGORY_COLORS.map(({ value, name }) => {
          const isUsed = usedColors.has(value)
          const label = isUsed ? t.categories.colorTaken(t.colors[name]) : t.colors[name]
          return (
            <button
              type="button"
              key={value}
              role="radio"
              aria-checked={color === value}
              aria-label={label}
              title={label}
              onClick={() => onColorChange(value)}
              className="grid h-11 w-11 place-items-center rounded-full"
            >
              <span
                className={`grid h-8 w-8 place-items-center rounded-full ${color === value ? 'ring-2 ring-slate-500 ring-offset-2 dark:ring-slate-400 dark:ring-offset-slate-900' : ''}`}
                style={{ background: value }}
              >
                {/* Vergebene Farben sind wählbar, aber markiert: jede Kategorie soll möglichst eine eigene Farbe haben */}
                {isUsed && <span className="h-2 w-2 rounded-full bg-white/90 ring-1 ring-slate-900/30" aria-hidden="true" />}
              </span>
            </button>
          )
        })}
      </div>

      <div className="space-y-3" role="radiogroup" aria-label={t.common.icon}>
        {CATEGORY_ICON_GROUPS.map((group) => (
          <div key={group.area}>
            <p className="text-muted mb-1.5 text-sm">{t.areas[group.area]}</p>
            <div className="flex flex-wrap gap-1.5">
              {group.icons.map((iconOption) => (
                <IconOption key={iconOption} icon={iconOption} isSelected={icon === iconOption} onSelect={() => onIconChange(iconOption)} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
