interface ProgressBarProps {
  /** 0..1, Werte darüber werden abgeschnitten */
  ratio: number
  color: string
}

export function ProgressBar({ ratio, color }: ProgressBarProps) {
  const widthPercent = Math.min(100, Math.max(0, ratio * 100))
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
      <div className="h-full rounded-full" style={{ width: `${widthPercent}%`, background: color }} />
    </div>
  )
}
