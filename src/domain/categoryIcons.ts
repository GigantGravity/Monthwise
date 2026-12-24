/**
 * Kategorie-Symbole werden als Schlüssel gespeicherte, eigene Zeichnungen (siehe `ui/categoryIconArtwork.ts`).
 * Ältere Kategorien haben noch ein Emoji gespeichert. Es wird beim Anzeigen über `LEGACY_EMOJI_ICONS`
 * auf das passende Symbol abgebildet, so braucht es keine Datenmigration.
 */

export type CategoryArea =
  'home' | 'food' | 'mobility' | 'shopping' | 'leisure' | 'health' | 'digital' | 'family' | 'finance' | 'income' | 'other'

/** Auswahl an Symbolen für Kategorien, nach Bereichen gruppiert */
export const CATEGORY_ICON_GROUPS: Array<{ area: CategoryArea; icons: string[] }> = [
  {
    area: 'home',
    icons: ['home', 'bulb', 'key', 'sofa', 'broom', 'hammer', 'plant', 'wifi', 'flame', 'water'],
  },
  { area: 'food', icons: ['cart', 'restaurant', 'coffee', 'bread', 'pizza', 'beer', 'soda'] },
  {
    area: 'mobility',
    icons: ['car', 'train', 'fuel', 'plane', 'suitcase', 'bicycle', 'scooter', 'taxi', 'parking', 'gear'],
  },
  { area: 'shopping', icons: ['shopping-bag', 'shirt', 'gift'] },
  {
    area: 'leisure',
    icons: [
      'party',
      'gamepad',
      'clapperboard',
      'dumbbell',
      'football',
      'music',
      'palette',
      'camera',
      'fishing',
      'swim-ring',
      'beach',
      'ticket',
    ],
  },
  { area: 'health', icons: ['first-aid', 'scissors', 'tooth', 'glasses', 'lotion', 'brain'] },
  { area: 'digital', icons: ['subscription', 'phone', 'laptop', 'cloud', 'headphones'] },
  { area: 'family', icons: ['baby-bottle', 'paw', 'books', 'graduation', 'teddy', 'heart-gift', 'ring'] },
  { area: 'finance', icons: ['shield', 'receipt', 'bank', 'credit-card', 'town-hall', 'money-wings', 'piggy-bank', 'coin', 'target'] },
  { area: 'income', icons: ['briefcase', 'cash', 'chart', 'freelancer', 'price-tag', 'refund'] },
  { area: 'other', icons: ['box'] },
]

export const CATEGORY_ICONS = CATEGORY_ICON_GROUPS.flatMap((group) => group.icons)

/** Symbol für neue Kategorien */
export const DEFAULT_CATEGORY_ICON = 'box'

/** Symbol für Einträge ohne Kategorie, nicht auswählbar */
export const UNKNOWN_CATEGORY_ICON = 'unknown'

/** Emojis der früheren Symbolauswahl für Kategorien und Sparziele. 📱 war das Symbol für „Abos & Verträge“, deshalb das Abo-Symbol. */
export const LEGACY_EMOJI_ICONS: Record<string, string> = {
  '🏠': 'home',
  '💡': 'bulb',
  '🔑': 'key',
  '🛋️': 'sofa',
  '🧹': 'broom',
  '🔧': 'hammer',
  '🪴': 'plant',
  '📶': 'wifi',
  '🔥': 'flame',
  '💧': 'water',
  '🛒': 'cart',
  '🍽️': 'restaurant',
  '☕': 'coffee',
  '🥖': 'bread',
  '🍕': 'pizza',
  '🍺': 'beer',
  '🥤': 'soda',
  '🚗': 'car',
  '🚆': 'train',
  '⛽': 'fuel',
  '✈️': 'plane',
  '🚲': 'bicycle',
  '🛴': 'scooter',
  '🚕': 'taxi',
  '🅿️': 'parking',
  '🔩': 'gear',
  '🛍️': 'shopping-bag',
  '👕': 'shirt',
  '🎁': 'gift',
  '🎉': 'party',
  '🎮': 'gamepad',
  '🎬': 'clapperboard',
  '🏋️': 'dumbbell',
  '⚽': 'football',
  '🎵': 'music',
  '🎨': 'palette',
  '📷': 'camera',
  '🎣': 'fishing',
  '🏊': 'swim-ring',
  '🛟': 'swim-ring',
  '🏖️': 'beach',
  '🎟️': 'ticket',
  '💊': 'first-aid',
  '💇': 'scissors',
  '🦷': 'tooth',
  '👓': 'glasses',
  '🧴': 'lotion',
  '🧠': 'brain',
  '📱': 'subscription',
  '💻': 'laptop',
  '☁️': 'cloud',
  '🎧': 'headphones',
  '👶': 'baby-bottle',
  '🐾': 'paw',
  '📚': 'books',
  '🎓': 'graduation',
  '🧸': 'teddy',
  '💝': 'heart-gift',
  '💍': 'ring',
  '🛡️': 'shield',
  '🧾': 'receipt',
  '🏦': 'bank',
  '💳': 'credit-card',
  '🏛️': 'town-hall',
  '💸': 'money-wings',
  '🐷': 'piggy-bank',
  '🪙': 'coin',
  '🎯': 'target',
  '💼': 'briefcase',
  '💰': 'cash',
  '📈': 'chart',
  '🧑‍💻': 'freelancer',
  '🏷️': 'price-tag',
  '↩️': 'refund',
  '📦': 'box',
  '❔': UNKNOWN_CATEGORY_ICON,
}

/** Gespeichertes Symbol (Schlüssel oder altes Emoji) als Schlüssel; Unbekanntes bleibt unverändert */
export const resolveCategoryIcon = (icon: string): string => LEGACY_EMOJI_ICONS[icon] ?? icon
