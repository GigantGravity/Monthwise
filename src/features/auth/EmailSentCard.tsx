import { useState } from 'react'
import { requestPasswordReset, resendConfirmationEmail } from '../../data/auth'
import { useI18n } from '../../i18n/useI18n'
import { RichText } from '../../ui/RichText'
import { AuthNotice } from './AuthNotice'
import { useAuthRequest } from './useAuthRequest'

export type EmailPurpose = 'confirmation' | 'passwordReset'

interface EmailSentCardProps {
  email: string
  purpose: EmailPurpose
  onBack: () => void
}

/** Erklärt, wie es nach dem Versand einer E-Mail weitergeht */
export function EmailSentCard({ email, purpose, onBack }: EmailSentCardProps) {
  const { t } = useI18n()
  const [isSentAgain, setIsSentAgain] = useState(false)
  const { run, isRunning, errorText } = useAuthRequest()
  const isConfirmation = purpose === 'confirmation'

  async function handleSendAgain() {
    setIsSentAgain(false)
    const send = isConfirmation ? resendConfirmationEmail : requestPasswordReset
    if (await run(() => send(email))) setIsSentAgain(true)
  }

  return (
    <section className="card space-y-4">
      <div role="status" className="space-y-2">
        <h2 className="text-lg font-semibold">{t.auth.checkInbox}</h2>
        <p className="wrap-anywhere">
          <RichText text={isConfirmation ? t.auth.confirmationSent(email) : t.auth.resetSent(email)} />
        </p>
      </div>
      <p className="text-muted text-sm text-pretty">{isConfirmation ? t.auth.confirmationMissing : t.auth.resetMissing}</p>
      {errorText && <AuthNotice tone="error">{errorText}</AuthNotice>}
      {isSentAgain && <AuthNotice tone="info">{t.auth.sentAgain}</AuthNotice>}
      <button onClick={onBack} className="btn-primary w-full">
        {t.auth.backToSignIn}
      </button>
      <button onClick={handleSendAgain} disabled={isRunning} className="btn-ghost w-full">
        {isRunning ? t.auth.submitting : t.auth.sendAgain}
      </button>
    </section>
  )
}
