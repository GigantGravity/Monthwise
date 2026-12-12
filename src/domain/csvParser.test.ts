import { describe, expect, it } from 'vitest'
import { decodeCsvBytes, detectDelimiter, parseCsv } from './csvParser'

describe('detectDelimiter', () => {
  it('erkennt Semikolon, Komma und Tabulator', () => {
    expect(detectDelimiter('a;b;c\n1;2;3')).toBe(';')
    expect(detectDelimiter('a,b,c\n1,2,3')).toBe(',')
    expect(detectDelimiter('a\tb\tc')).toBe('\t')
  })
})

describe('parseCsv', () => {
  it('versteht Anführungszeichen, maskierte Anführungszeichen und Umbrüche in Zellen', () => {
    const text = '"Name";"Zweck"\r\n"Markt ""Bio""";"Zeile 1\nZeile 2"\r\n'
    expect(parseCsv(text)).toEqual([
      ['Name', 'Zweck'],
      ['Markt "Bio"', 'Zeile 1\nZeile 2'],
    ])
  })

  it('überspringt leere Zeilen', () => {
    expect(parseCsv('a;b\n\n;\n1;2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })
})

describe('decodeCsvBytes', () => {
  it('liest UTF-8 und entfernt die BOM', () => {
    const bytes = new TextEncoder().encode('﻿Grüße').buffer as ArrayBuffer
    expect(decodeCsvBytes(bytes)).toBe('Grüße')
  })

  it('fällt bei ungültigem UTF-8 auf Windows-1252 zurück (z. B. Sparkasse)', () => {
    const windows1252Bytes = new Uint8Array([0x47, 0x72, 0xfc, 0xdf, 0x65]).buffer // "Grüße"
    expect(decodeCsvBytes(windows1252Bytes)).toBe('Grüße')
  })
})
