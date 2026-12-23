interface SegmentedControlProps<T extends string> {
  options: Array<{ value: T; label: string; activeClassName?: string }>
  value: T
  onChange: (value: T) => void
  /** Name der Gruppe für Screenreader */
  label?: string
}

export function SegmentedControl<T extends string>({ options, value, onChange, label }: SegmentedControlProps<T>) {
  return (
    <div className="flex rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800" role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const isActive = option.value === value
        return (
          <button
            type="button"
            role="radio"
            aria-checked={isActive}
            key={option.value}
            onClick={() => onChange(option.value)}
            className={`min-h-11 flex-1 whitespace-nowrap rounded-xl text-sm font-semibold transition ${
              isActive ? `bg-white shadow dark:bg-slate-700 ${option.activeClassName ?? ''}` : 'text-muted'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
