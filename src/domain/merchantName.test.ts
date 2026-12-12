import { describe, expect, it } from 'vitest'
import { createMerchantKey } from './merchantName'

describe('createMerchantKey', () => {
  it.each([
    ['STEAM PURCHASE 4711', 'steam'],
    ['Steam', 'steam'],
    ['steam.com', 'steam'],
    ['Amazon EU S.a.r.l.', 'amazon'],
    ['AMAZON PAYMENTS EUROPE S.C.A.', 'amazon'],
    ['REWE SAGT DANKE 12345678', 'rewe'],
    ['Lieferando.de', 'lieferando'],
    ['Hausverwaltung Muster GmbH & Co. KG', 'hausverwaltung muster'],
  ])('%s → %s', (name, expected) => expect(createMerchantKey(name)).toBe(expected))

  it('behält Namen, die nur aus ignorierten Teilen bestehen', () => expect(createMerchantKey('Lastschrift 123')).toBe('lastschrift 123'))
})
