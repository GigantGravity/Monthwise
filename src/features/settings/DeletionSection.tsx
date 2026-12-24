import { useState } from 'react'
import { signOut } from '../../data/auth'
import { OfflineError } from '../../data/remoteRepository'
import { financeStore } from '../../data/store'
import { useI18n } from '../../i18n/useI18n'
import { FieldError } from '../../ui/FieldError'
import { Sheet } from '../../ui/Sheet'

const ERROR_ID = 'deletion-error'

/** Endgültiges Löschen: mit Konto alles samt Konto, sonst die Daten auf diesem Gerät */
export function DeletionSection({ hasAccount }: { hasAccount: boolean }) {
  const { t } = useI18n()
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const texts = hasAccount ? t.settings.accountDeletion : t.settings.deviceDeletion
  return (
    <section className="card space-y-3">
      <h2 className="font-semibold">{texts.title}</h2>
      <p className="text-muted text-sm text-pretty">{texts.hint}</p>
      <button onClick={() => setIsDialogOpen(true)} className="btn-danger w-full">
        {texts.button}
      </button>
      {isDialogOpen && <DeletionDialog hasAccount={hasAccount} onClose={() => setIsDialogOpen(false)} />}
    </section>
  )
}

function DeletionDialog({ hasAccount, onClose }: { hasAccount: boolean; onClose: () => void }) {
  const { t } = useI18n()
  const texts = hasAccount ? t.settings.accountDeletion : t.settings.deviceDeletion
  const [word, setWord] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  async function handleDelete() {
    if (word.trim().toUpperCase() !== t.settings.deletionWord) return setErrorMessage(t.settings.wrongDeletionWord)
    setIsDeleting(true)
    try {
      if (hasAccount) {
        await financeStore.deleteAccount()
        await signOut()
      } else {
        await financeStore.deleteDataWithoutAccount()
        onClose()
      }
    } catch (error) {
      const reason = error instanceof OfflineError ? t.settings.noConnection : error instanceof Error ? error.message : String(error)
      setErrorMessage(t.settings.deleteFailed(reason))
      setIsDeleting(false)
    }
  }

  return (
    <Sheet title={texts.button} onClose={onClose}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void handleDelete()
        }}
        className="space-y-4 pb-2"
      >
        <p className="text-sm text-pretty">{texts.warning}</p>
        <div>
          <label className="block">
            <span className="text-muted mb-1 block text-sm font-medium">{t.settings.typeDeletionWord}</span>
            <input
              className="field"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={!!errorMessage}
              aria-describedby={errorMessage ? ERROR_ID : undefined}
              value={word}
              onChange={(event) => {
                setWord(event.target.value)
                setErrorMessage('')
              }}
            />
          </label>
          {errorMessage && <FieldError id={ERROR_ID}>{errorMessage}</FieldError>}
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn-ghost flex-1">
            {t.common.cancel}
          </button>
          <button disabled={isDeleting} className="btn-danger flex-1">
            {t.common.delete}
          </button>
        </div>
      </form>
    </Sheet>
  )
}
