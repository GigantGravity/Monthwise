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
      ' tesco',
      'sainsbury',
      ' asda',
      'waitrose',
      'morrisons',
      'ocado',
      'walmart',
      'kroger',
      'trader joe',
      'whole foods',
      'costco',
      'safeway',
      'publix',
      'migros',
      ' coop ',
      ' coop-',
      'co-op',
      'denner',
      ' volg ',
      'bakery',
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
      'deliveroo',
      'just eat',
      'just-eat',
      'uber eats',
      'doordash',
      'grubhub',
      'greggs',
      'pret a manger',
      'nando',
      'costa coffee',
      'chipotle',
      'dunkin',
      'taco bell',
      'wendy',
      'eat.ch',
    ],
  },
  {
    categoryName: 'Wohnen',
    keywords: [
      'miete',
      'nebenkosten',
      'hausverwaltung',
      'stadtwerke',
      'strom',
      'vattenfall',
      'e.on',
      'eon ',
      'gasag',
      'rundfunk',
      'ikea',
      ' rent ',
      'mortgage',
      'council tax',
      'octopus energy',
      'british gas',
      'thames water',
      'electric',
      'serafe',
    ],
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
      ' tfl ',
      'tfl.gov',
      'trainline',
      'national rail',
      'lyft',
      'amtrak',
      'chevron',
      'exxon',
      'texaco',
      ' bp ',
      ' sbb',
      'postauto',
      ' zvv',
      'parking',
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
      'hulu',
      'comcast',
      'xfinity',
      'verizon',
      't-mobile',
      ' at&t',
      'virgin media',
      'swisscom',
      'sunrise',
      'salt mobile',
      'puregym',
      'planet fitness',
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
      'argos',
      'john lewis',
      'currys',
      'best buy',
      ' target ',
      ' etsy',
      'digitec',
      'galaxus',
      'superdrug',
    ],
  },
  {
    categoryName: 'Gesundheit',
    keywords: [
      'apotheke',
      'arzt',
      'zahnarzt',
      'praxis',
      'klinik',
      'docmorris',
      'shop apotheke',
      'pharmacy',
      'dentist',
      'walgreens',
      ' cvs',
      'amavita',
    ],
  },
  {
    categoryName: 'Versicherungen',
    keywords: [
      'versicherung',
      'allianz',
      'huk',
      'axa',
      'ergo',
      'generali',
      'debeka',
      'barmer',
      'techniker',
      ' aok',
      'dak',
      'insurance',
      'geico',
      'state farm',
      'aviva',
      'helsana',
      'swica',
      'mobiliar',
    ],
  },
  {
    categoryName: 'Reisen',
    keywords: [
      'booking.com',
      'airbnb',
      'lufthansa',
      'eurowings',
      'ryanair',
      'easyjet',
      'hotel',
      'expedia',
      'british airways',
      'swiss intl',
      'delta air',
      'united airlines',
      'american airlines',
      'marriott',
      'hilton',
    ],
  },
  {
    categoryName: 'Freizeit',
    keywords: [
      'kino',
      'cinemaxx',
      'eventim',
      'steam',
      'playstation',
      'nintendo',
      'museum',
      'theater',
      'theatre',
      'cinema',
      'cineworld',
      'odeon',
      'ticketmaster',
    ],
  },
  { categoryName: 'Gehalt', keywords: ['gehalt', 'lohn', 'bezüge', 'bezuege', 'salary', 'payroll', 'wages', 'salär', 'direct dep'] },
]

const FALLBACK_CATEGORY_NAMES: Record<EntryKind, string> = { expense: 'Sonstiges', income: 'Sonstige Einnahmen' }

export const normalizeForMatching = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').trim()

export interface CategorySuggestion {
  categoryId: string | null
  /** false: nichts erkannt, die Kategorie ist nur ein Platzhalter */
  isCertain: boolean
}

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

  return function suggestCategoryId(kind: EntryKind, note: string, details = ''): CategorySuggestion {
    const learned = note ? learnedCategoryByMerchant.get(`${kind}:${createMerchantKey(note)}`) : undefined
    if (learned) return { categoryId: learned, isCertain: true }

    const searchText = ` ${normalizeForMatching(`${note} ${details}`)} `
    for (const rule of KEYWORD_RULES) {
      const categoryId = findByName(kind, rule.categoryName)
      if (categoryId && rule.keywords.some((keyword) => searchText.includes(keyword))) return { categoryId, isCertain: true }
    }
    return { categoryId: findByName(kind, FALLBACK_CATEGORY_NAMES[kind]), isCertain: false }
  }
}
