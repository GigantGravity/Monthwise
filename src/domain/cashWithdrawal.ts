/**
 * Erkennt Bargeldabhebungen im Kontoauszug. Sie sind keine Ausgabe, sondern nur ein Wechsel von Konto zu Bargeld:
 * Was man bar bezahlt, wird einzeln eingetragen, sonst zählt es doppelt.
 * "Cashpoint" und "Cash machine" heißt der Automat in Großbritannien, "Bancomat" und "Postomat" in der Schweiz.
 * "GAA"/"GA NR" = Geldausgabeautomat, so kürzen Volksbanken und Sparkassen es ab.
 */
// Wortanfang genügt bei langen Begriffen ("Bargeldauszahlung", "Geldautomaten"), Kürzel nur als ganzes Wort ("Gaarden" nicht)
const CASH_WITHDRAWAL_PATTERN =
  /(^|[^\p{L}])(geldautomat|bargeld|barauszahlung|cashpoint|cash machine|bancomat|postomat|(gaa|ga nr|atm|cash withdrawal)(?!\p{L}))/iu

export const isCashWithdrawal = (text: string) => CASH_WITHDRAWAL_PATTERN.test(text.replace(/\s+/g, ' '))
