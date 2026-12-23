import { describe, expect, it } from 'vitest'
import { detectLanguage } from './language'

describe('detectLanguage', () => {
  it.each(['de', 'de-DE', 'de-CH', 'DE-at'])('wählt Deutsch für %s', (browserLanguage) =>
    expect(detectLanguage(browserLanguage)).toBe('de'),
  )

  it.each(['en-US', 'fr-FR', 'den', ''])('wählt Englisch für "%s"', (browserLanguage) => expect(detectLanguage(browserLanguage)).toBe('en'))
})
