/** Zeigt **so markierte** Teile eines Textes fett, damit Übersetzungen ganze Sätze bleiben */
export function RichText({ text, boldClassName }: { text: string; boldClassName?: string }) {
  return text.split('**').map((part, index) =>
    index % 2 === 1 ? (
      <b key={index} className={boldClassName}>
        {part}
      </b>
    ) : (
      part
    ),
  )
}
