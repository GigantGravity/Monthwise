export function LoadingScreen() {
  return (
    <div className="grid min-h-dvh place-items-center" aria-label="Lädt">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
    </div>
  )
}
