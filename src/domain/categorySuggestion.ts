import { createMerchantKey } from './merchantName'
import type { Category, EntryKind, Transaction } from './types'

/** Stichwörter im Empfänger oder Verwendungszweck → Name der Standard-Kategorie */
const KEYWORD_RULES: Array<{ categoryName: string; keywords: string[] }> = [
  {
    categoryName: 'Lebensmittel',
    keywords: [
      'rewe',
      'edeka',
      'aldi',
      'lidl',
      'netto',
      'penny',
      'kaufland',
      'globus',
      'tegut',
      'denns',
      'alnatura',
      'bäckerei',
      'baeckerei',
    ],
  },
  {
    categoryName: 'Restaurant & Café',
    keywords: [
      'lieferando',
      'wolt',
      'restaurant',
      'mcdonald',
      'burger king',
      'starbucks',
      'café',
      'cafe ',
      'pizzeria',
      'subway',
      'kfc',
      'vapiano',
    ],
  },
  {
    categoryName: 'Wohnen',
    keywords: ['miete', 'nebenkosten', 'hausverwaltung', 'stadtwerke', 'strom', 'vattenfall', 'e.on', 'eon ', 'gasag', 'rundfunk', 'ikea'],
  },
  {
    categoryName: 'Mobilität',
    keywords: [
      'deutsche bahn',
      'db vertrieb',
      'db fernverkehr',
      'bvg',
      'mvg',
      'hvv',
      'rmv',
      'vrr',
      'deutschlandticket',
      'shell',
      'aral',
      'esso',
      'total',
      'jet ',
      'tankstelle',
      'uber',
      'free now',
      'flixbus',
      'parken',
      'parkhaus',
    ],
  },
  {
    categoryName: 'Abos & Verträge',
    keywords: [
      'netflix',
      'spotify',
      'disney',
      'apple.com',
      'itunes',
      'google',
      'amazon prime',
      'youtube',
      'telekom',
      'vodafone',
      'o2 ',
      'telefonica',
      '1&1',
      'congstar',
      'fitx',
      'mcfit',
      'urban sports',
    ],
  },
  {
    categoryName: 'Shopping',
    keywords: [
      'amazon',
      'zalando',
      'otto',
      'h&m',
      'zara',
      'primark',
      'mediamarkt',
      'saturn',
      'ebay',
      'paypal',
      'dm-drogerie',
      'dm drogerie',
      'rossmann',
      'douglas',
    ],
  },
  { categoryName: 'Gesundheit', keywords: ['apotheke', 'arzt', 'zahnarzt', 'praxis', 'klinik', 'docmorris', 'shop apotheke'] },
  {
    categoryName: 'Versicherungen',
    keywords: ['versicherung', 'allianz', 'huk', 'axa', 'ergo', 'generali', 'debeka', 'barmer', 'techniker', ' aok', 'dak'],
  },
  { categoryName: 'Reisen', keywords: ['booking.com', 'airbnb', 'lufthansa', 'eurowings', 'ryanair', 'easyjet', 'hotel', 'expedia'] },
  { categoryName: 'Freizeit', keywords: ['kino', 'cinemaxx', 'eventim', 'steam', 'playstation', 'nintendo', 'museum', 'theater'] },
  { categoryName: 'Gehalt', keywords: ['gehalt', 'lohn', 'bezüge', 'bezuege', 'salary'] },
]

const FALLBACK_CATEGORY_NAMES: Record<EntryKind, string> = { expense: 'Sonstiges', income: 'Sonstige Einnahmen' }

export const normalizeForMatching = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').trim()

/**
 * Schlägt eine Kategorie vor:
 * 1. Gleicher Händler wurde schon einmal kategorisiert → dieselbe Kategorie (lernt aus deinen Zuordnungen,
 *    Nummern und Zusätze wie "GmbH" oder "Purchase" zählen dabei nicht)
 * 2. Stichwort-Regeln für bekannte Händler
 * 3. "Sonstiges" bzw. "Sonstige Einnahmen"
 */
export function createCategorySuggester(categories: Category[], existingTransactions: Transaction[]) {
  const categoryIds = new Set(categories.map((category) => category.id))
  const categoryIdByName = new Map(categories.map((category) => [`${category.kind}:${normalizeForMatching(category.name)}`, category.id]))
  const findByName = (kind: EntryKind, name: string) => categoryIdByName.get(`${kind}:${normalizeForMatching(name)}`) ?? null

  const learnedCategoryByMerchant = new Map<string, string>()
  for (const transaction of [...existingTransactions].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))) {
    if (transaction.note && transaction.categoryId && categoryIds.has(transaction.categoryId)) {
      learnedCategoryByMerchant.set(`${transaction.kind}:${createMerchantKey(transaction.note)}`, transaction.categoryId)
    }
  }

  return function suggestCategoryId(kind: EntryKind, note: string, details = ''): string | null {
    const learned = note ? learnedCategoryByMerchant.get(`${kind}:${createMerchantKey(note)}`) : undefined
    if (learned) return learned

    const searchText = ` ${normalizeForMatching(`${note} ${details}`)} `
    for (const rule of KEYWORD_RULES) {
      const categoryId = findByName(kind, rule.categoryName)
      if (categoryId && rule.keywords.some((keyword) => searchText.includes(keyword))) return categoryId
    }
    return findByName(kind, FALLBACK_CATEGORY_NAMES[kind])
  }
}
