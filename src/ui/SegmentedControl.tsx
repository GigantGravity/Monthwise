interface SegmentedControlProps<T extends string> {
  options: Array<{ value: T; label: string; activeClassName?: string }>
  value: T
  onChange: (value: T) => void
  size?: 'small' | 'normal'
}

export function SegmentedControl<T extends string>({ options, value, onChange, size = 'normal' }: SegmentedControlProps<T>) {
  const padding = size === 'small' ? 'px-3 py-1' : 'py-2'
  return (
    <div className="flex rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800" role="radiogroup">
      {options.map((option) => {
        const isActive = option.value === value
        return (
          <button
            type="button"
            role="radio"
            aria-checked={isActive}
            key={option.value}
            onClick={() => onChange(option.value)}
            className={`flex-1 whitespace-nowrap rounded-xl text-sm font-semibold transition ${padding} ${
              isActive ? `bg-white shadow dark:bg-slate-700 ${option.activeClassName ?? ''}` : 'text-slate-500'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export const ENTRY_KIND_OPTIONS = [
  { value: 'expense' as const, label: 'Ausgabe', activeClassName: 'text-rose-600 dark:text-rose-400' },
  { value: 'income' as const, label: 'Einnahme', activeClassName: 'text-emerald-600 dark:text-emerald-400' },
]
