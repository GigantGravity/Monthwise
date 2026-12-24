import { describe, expect, it } from 'vitest'
import { findAuthErrorCode } from './authErrors'

describe('findAuthErrorCode', () => {
  it.each([
    ['invalid_credentials', 'invalidCredentials'],
    ['email_not_confirmed', 'emailNotConfirmed'],
    ['same_password', 'samePassword'],
    ['over_request_rate_limit', 'tooManyAttempts'],
    ['over_email_send_rate_limit', 'tooManyAttempts'],
  ])('ordnet %s zu', (code, expected) => {
    expect(findAuthErrorCode({ name: 'AuthApiError', code })).toBe(expected)
  })

  it('erkennt eine fehlende Verbindung', () => {
    expect(findAuthErrorCode({ name: 'AuthRetryableFetchError' })).toBe('offline')
  })

  it('meldet unbekannte Fehler als unbekannt', () => {
    expect(findAuthErrorCode({ name: 'AuthApiError', code: 'hook_timeout' })).toBeNull()
    expect(findAuthErrorCode({ name: 'AuthUnknownError' })).toBeNull()
  })
})
