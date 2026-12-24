import { useState, type FormEvent } from 'react'
import { requestPasswordReset } from '../../data/auth'
import { isEmailValid } from '../../domain/emailAddress'
import { useI18n } from '../../i18n/useI18n'
import { AuthNotice } from './AuthNotice'
import { EMAIL_FIELD_ID, EmailField } from './EmailField'
import { useAuthRequest } from './useAuthRequest'

interface ForgotPasswordFormProps {
  email: string
  onEmailChange: (email: string) => void
  onSent: () => void
  onBack: () => void
}

export function ForgotPasswordForm({ email, onEmailChange, onSent, onBack }: ForgotPasswordFormProps) {
  const { t } = useI18n()
  const [isSubmitted, setIsSubmitted] = useState(false)
  const { run, isRunning, errorText } = useAuthRequest()

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setIsSubmitted(true)
    if (!isEmailValid(email)) return document.getElementById(EMAIL_FIELD_ID)?.focus()
    if (await run(() => requestPasswordReset(email.trim()))) onSent()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t.auth.resetPassword}</h2>
        <p className="text-muted text-sm text-pretty">{t.auth.resetPasswordHint}</p>
      </div>
      <EmailField value={email} onChange={onEmailChange} isSubmitted={isSubmitted} />
      {errorText && <AuthNotice tone="error">{errorText}</AuthNotice>}
      <button className="btn-primary w-full" disabled={isRunning}>
        {isRunning ? t.auth.submitting : t.auth.sendLink}
      </button>
      <button type="button" onClick={onBack} className="btn-ghost w-full">
        {t.auth.backToSignIn}
      </button>
    </form>
  )
}
