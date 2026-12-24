# AGENTS.md – Regeln für die Arbeit an Monthwise

Diese Datei gilt für **alle**, die an diesem Repository arbeiten: Menschen und KI-Agenten.
Sie ist verbindlich. Wer von einer Regel abweichen will, begründet das im Pull Request.

## Projekt in einem Satz

Monthwise ist eine Web-App (PWA), die zeigt, wofür und wie viel man jeden Monat ausgibt.
Sie läuft im Browser und auf dem iPhone-Homescreen, Daten werden über Supabase zwischen Geräten synchronisiert.

## Zusammenarbeit

- **Nichts pushen oder mergen ohne Durchsicht durch den Repository-Owner.** Änderungen erst lokal zeigen, dann nach OK pushen.
- Arbeit auf Feature-Branches (`feat/…`, `fix/…`), Integration in `main` nur per Pull Request mit grüner CI.
- Kommentare und Dokumentation auf **Deutsch**. Bezeichner im Code (Variablen, Funktionen, Typen) auf **Englisch**. UI-Texte immer auf **Deutsch und Englisch** (siehe „Sprachen“).

## Prinzipien

| Prinzip                    | Was das hier konkret heißt                                                                                                                                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **KISS**                   | Die einfachste Lösung, die funktioniert. Keine Abstraktion „für später“. Lieber eine klare Funktion als ein cleveres Konstrukt.                                                                                        |
| **DRY**                    | Wiederkehrende UI in `src/ui/`, wiederkehrende Logik in `src/domain/`. Gleiche Logik nie zweimal schreiben, aber auch nicht zwanghaft zusammenlegen, was nur zufällig ähnlich aussieht.                                |
| **YAGNI**                  | Nur bauen, was jetzt gebraucht wird. Keine ungenutzten Optionen, Parameter oder Features. Toten Code löschen.                                                                                                          |
| **Separation of Concerns** | Reine Logik (`domain`) kennt weder React noch Supabase. Datenzugriff (`data`) kennt kein React-UI. Komponenten rechnen nicht selbst, sondern rufen Domain-Funktionen auf.                                              |
| **SOLID**                  | Eine Datei/Klasse = eine Aufgabe. Abhängigkeiten über Schnittstellen (z. B. `RemoteRepository`), damit sie in Tests ersetzt werden können. Neue Datenquellen durch neue Implementierung, nicht durch `if`-Ketten.      |
| **Sprechende Namen**       | `calculateTotals()` statt `calc()`, `transaction` statt `t`, `isExceeded` statt `flag`. Boolesche Werte mit `is/has/can`, Event-Handler mit `handle…`/`on…`. Keine Abkürzungen außer allgemein üblichen (`id`, `url`). |

## Projektstruktur

```
src/
  domain/     Reine Geschäftslogik und Typen (Geld, Datum, Statistik, CSV). Keine Seiteneffekte, vollständig unit-getestet.
  i18n/       Texte auf Deutsch und Englisch, Sprachwahl, Hook `useI18n()`.
  data/       Datenhaltung: FinanceStore (offline-fähiger Cache + Sync), RemoteRepository-Schnittstelle, Supabase-Anbindung, Auth.
  ui/         Wiederverwendbare, fachlich neutrale UI-Bausteine (Sheet, SegmentedControl, CategoryIcon …).
  features/   Bildschirme und fachliche Komponenten, je Feature ein Ordner (month, transactions, trend, categories, settings, auth).
  app/        App-Gerüst: Navigation, Anmeldestatus, Zusammenstecken der Features.
  testing/    Test-Hilfen (Factories). Nie im Produktionscode importieren.
e2e/          End-to-End-Tests (Playwright) für kritische Abläufe.
supabase/     Datenbankschema (schema.sql) und Datenbank-Tests (tests/).
```

Abhängigkeitsrichtung: `features → ui, i18n, data, domain` · `ui → i18n, data, domain` · `i18n → data, domain` · `data → domain` · `domain → nichts`.
`ui` darf `domain`-Typen nutzen, aber keine Features importieren.

## Code-Stil

- TypeScript im `strict`-Modus, kein `any` (ESLint erzwingt das). Typen-Importe mit `import type`.
- Formatierung ausschließlich durch **Prettier**, Regeln durch **ESLint**. Nie von Hand gegen die Tools formatieren.
- React: Funktionskomponenten, benannte Exporte, Props als `interface …Props`. Zustand so lokal wie möglich.
- Komponenten klein halten (Richtwert: unter ~150 Zeilen). Wird es größer, Teilkomponenten herausziehen.
- Kommentare erklären das **Warum**, nicht das Was.
- Barrierefreiheit: echte `<button>`/`<label>`, `aria-label` für Icon-Buttons, ausreichender Kontrast, Bedienung per Tastatur.
- Mobile first: Layout muss auf 375 px Breite ohne horizontales Scrollen funktionieren. Eingabefelder mit mindestens 16 px Schrift (sonst zoomt iOS).
- Zwei Layouts: Smartphone mit Tab-Leiste unten, Desktop ab 1024 px (`lg:`) mit Seitenleiste und mehrspaltigen Ansichten. Dieselben Komponenten, angepasst per Tailwind-Breakpoints, keine getrennten Desktop-Komponenten für dieselbe Funktion.

## Gestaltung

Bewusst so entschieden, bei Änderungen beibehalten:

- **Kategorie-Symbole** sind eigene, mehrfarbige Zeichnungen mit dunklem Umriss (`src/ui/categoryIconArtwork.ts`), keine Emojis und keine vereinfachten Piktogramme. Weißer Sticker-Rand und weicher Schatten am Boden kommen aus `CategoryIcon`. Keine Kachel dahinter, Symbole nicht schräg stellen.
- **Kategorie-Farben:** Jede Kategorie soll eine eigene, klar unterscheidbare Farbe haben. Die Palette steht in `src/domain/categoryColors.ts`, neue Kategorien bekommen automatisch eine freie Farbe. Keine ähnlichen Farbtöne ergänzen.
- **Ring als Mittelpunkt:** Die Monatsübersicht beginnt mit dem Ring aus dem App-Icon, in der Mitte die Ausgaben, direkt darunter die größten Kategorien. Am Handy müssen Kategorien ohne Scrollen sichtbar sein. Keine Farbverlauf-Karte darüber.
- **Nur die größten fünf Kategorien** stehen einzeln im Ring und in der Liste, dazu alle mit Budget-Warnung. Der Rest ist als „weitere Kategorien“ zusammengefasst (`splitCategorySummaries`).
- **Ein Maßstab je Darstellung:** Der Ring zeigt Anteile am Monat, Balken in der Monatsübersicht nur das verbrauchte Budget.
- **Wenig Platz in der Monatsübersicht:** Passen Einnahmen und „Übrig“ nicht neben den Ring, stehen sie darunter (`MonthSummary`, abhängig von der Breite der Karte und der Länge der Beträge). Beträge werden nie gekürzt, Kategorienamen bekommen bis zu zwei Zeilen, Notizen in der Liste bleiben einzeilig.
- **Rot und Orange als Warnfarbe** gelten nur dem Budget-Status und ersetzen nie die Farbe der Kategorie (Punkt vor dem Namen).
- **Vormonatsvergleich:** Der laufende Monat wird nur bis zum heutigen Tag verglichen (`compareWithPreviousMonth`). Ab 1000 % steht „deutlich mehr“ statt einer Zahl.
- **Verlauf:** Ein Balken je Monat, aufgeteilt in die Farben der größten Kategorien wie im Ring, Einnahmen nur als Linie. Ein Tipp auf einen Monat zeigt erst die Beträge, „Monat öffnen“ führt hin. Ein Tipp auf eine Kategorie zeigt nur ihre Entwicklung.
- **Durchschnitte** rechnen nur mit abgeschlossenen Monaten (`findCompletedMonths`). In der Sparquote zählt Sparen nicht als Ausgabe (`excludeSavings`).
- **Einträge** stehen als eine durchgehende Liste mit Tagesüberschriften, keine Karte pro Tag. Eine Tagessumme gibt es nur bei mehreren Einträgen. Lange Listen zeigen zuerst die neuesten Tage (`PagedTransactionList`), Summen zählen immer alles.
- **Einträge löschen** geht ohne Rückfrage, dafür mit „Rückgängig“ (`UndoDeletionToast`, am Desktop auch Strg/Cmd+Z). Es holt alle Löschungen zurück, solange der Hinweis steht. Rückfragen bleiben, wo sich etwas nicht zurücknehmen lässt (z. B. Kategorien, Konto).
- **Kategorien-Seite:** oben das verbrauchte Gesamtbudget, dann Kategorien mit Budget nach Auslastung, danach die übrigen (`createCategoryOverview`). Budgets sehen überall gleich aus (`BudgetLine`).
- **Kategorie bearbeiten:** Name und Budget zuerst, Farbe und Symbol erst nach dem Aufklappen. Die Art lässt sich nur ohne Einträge ändern, gleiche Namen je Art sind nicht erlaubt (der Sync würde sie zusammenführen). Beim Löschen können die Einträge in eine andere Kategorie umziehen.
- **Sparziele:** Buchungen klappen am Ziel auf und führen zum Eintrag. Einträge eines Sparziels behalten ihre Art, sonst würde aus einer Einzahlung eine Entnahme. Buchen geht nachträglich, aber nicht für die Zukunft, danach steht „Rückgängig“ (`UndoToast`). Der nötige Monatsbetrag erscheint nur mit Zieldatum (`calculateSavingsPlan`). Offene Ziele stehen vor erreichten. Symbole sind dieselben Zeichnungen wie bei Kategorien.
- **Einstellungen:** Häufiges steht oben (Kategorien, Import), endgültiges Löschen allein ganz unten und nur nach Eintippen eines Worts. Texte passen zur Nutzung mit oder ohne Konto.
- **Anmeldung:** Fehler stehen am Feld oder direkt über dem Knopf, nie darunter. Meldungen von Supabase werden über ihren Code übersetzt (`src/data/authErrors.ts`). Es gibt nur ein Passwortfeld, zum Prüfen dient der Anzeigen-Knopf. „Ohne Konto nutzen“ bleibt ein gleichwertiger, gut sichtbarer Weg.
- **Kein Verrat von Konten:** Supabase meldet nicht, ob es zu einer Adresse ein Konto gibt. Texte nach Registrierung und Zurücksetzen erklären deshalb beide Fälle (`EmailSentCard`).
- **Abmelden** gilt nur für dieses Gerät und muss auch ohne Verbindung klappen (`signOut` mit `scope: 'local'`).
- **Sicherung wiederherstellen** (`src/data/backup.ts`) ergänzt nur Fehlendes und ändert nichts Vorhandenes. Die Datei wird wie eine fremde Eingabe geprüft. Bekommen Datensätze neue Felder, dort die Prüfung und in `currencyDefaults.ts` den Standardwert für ältere Sicherungen ergänzen.
- **Suche:** Ein Feld für Notiz, Kategorie, Sparziel und Betrag, unabhängig von Akzenten und Umlauten (`searchTransactions`). Die Summe steht groß über den Treffern und zählt immer alle, auch wenn erst ein Teil gezeigt wird (`takeNewestDays`). Am Smartphone bleiben die genauen Filter eingeklappt.
- **Tagesüberschriften** nennen das Jahr, sobald es nicht das laufende ist (`formatDayLabel`).
- **Sync-Status am Smartphone** erscheint nur bei Problemen, dann in Worten und mit „Erneut versuchen“ (`SyncProblemNotice`). Farbe allein reicht nie als Meldung.
- **Rückmeldung beim Tippen:** Knöpfe werden beim Drücken blasser (global in `src/index.css`), weil das Aufblitzen des Browsers abgeschaltet ist. Text auf Knöpfen lässt sich nicht markieren, Inhalte schon. Zoomen nie sperren.
- **Wischgesten** (`useSwipe`): Das Element folgt dem Finger genau und läuft mit dessen Schwung aus, ohne Nachschwingen. Es zählt die Strecke oder schnelles Wischen, zurückwischen bricht ab, ein Abbruch durch das System löst nie etwas aus. Während der Bewegung keinen React-State setzen. Rückfragen vor dem Schließen über `canClose` von `Sheet`, nicht in `onClose`.
- **Statusleiste am iPhone:** Der obere Rand bleibt in der Farbe der Seite, kein eigener Streifen dahinter. Seit iOS 26 legt das System dort selbst einen Schleier darüber, der sich nicht abschalten lässt.
- **Höhe der installierten App:** Seiten sind dort mindestens `100vh` hoch (`src/index.css`), sonst steht die Tab-Leiste am iPhone nach dem Start auf kurzen Seiten zu weit oben. Prüfen lässt sich das nur mit einem Build, dem Entwicklungsserver fehlt das Manifest.
- **Tippflächen** mindestens 44 px hoch, auch bei Textknöpfen.
- **Kontrast:** Text mindestens 4,5:1. Für Nebentext `text-muted` verwenden, nicht `text-slate-400`.
- **Alte Daten:** Früher gespeicherte Emojis und Farben werden beim Anzeigen zugeordnet (`LEGACY_EMOJI_ICONS`, `LEGACY_COLORS`). Diese Zuordnungen nicht entfernen, eine Datenmigration gibt es nicht.
- **Tab-Leiste am Smartphone** darf nicht gequetscht wirken: zwei Tabs, Plus-Knopf, zwei Tabs. Weitere Bereiche kommen unter „Mehr“ (`mobileParent` in `src/ui/navigationTabs.tsx`). Die Seitenleiste am Desktop zeigt alle Bereiche.

## Währungen

- **Primärwährung:** Summen, Budgets und Sparziele rechnen in der Primärwährung. `FinanceStore.getState()` liefert alle Beträge schon umgerechnet, Komponenten rechnen nicht selbst um.
- **Gespeichert wird, was eingegeben wurde:** `original` enthält Betrag und Währung der Eingabe, `amount` den Betrag in der damaligen Primärwährung. Ein Wechsel der Primärwährung ändert gespeicherte Einträge nicht, nur Budgets und Sparziele werden einmalig umgerechnet.
- **Kurs vom Tag des Eintrags**, damit sich vergangene Monate nicht nachträglich ändern.
- **Keine Kursabfrage zur Laufzeit:** Die Kurse werden mit der App ausgeliefert (`npm run rates`, automatisch vor jedem Veröffentlichen).
- **Alte Daten** ohne Währung sind in Euro (`src/data/currencyDefaults.ts`). Diese Zuordnung nicht entfernen.
- `formatMoney()` immer mit Währung aufrufen, nie ein festes „€“ in Texte schreiben.

## Sprachen

- **Keine festen Texte in Komponenten:** Alle UI-Texte stehen in `src/i18n/de.ts` und `src/i18n/en.ts`. Fehlt eine Übersetzung, meldet das TypeScript.
- **Zugriff nur über `useI18n()`:** liefert die Texte (`t`, die übliche Kurzform) sowie `formatMoney`, `parseAmount`, `formatDayLabel` usw. in der richtigen Schreibweise. Ganze Sätze übersetzen, nicht zusammensetzen. Fettes mit `**…**` und `RichText`.
- **`domain` und `data` kennen keine UI-Texte**, sondern liefern Schlüssel (z. B. `'missingColumns'`) oder bekommen Texte und Sprache übergeben.
- **Standardkategorien sind immer mit ihrem deutschen Namen gespeichert** und werden nur beim Anzeigen übersetzt (`src/i18n/categoryNames.ts`). Feste IDs, Import-Vorschläge und Sparziele hängen an diesen Namen. In der Oberfläche `useCategories()` verwenden. Selbst gewählte Namen werden nicht übersetzt.
- **Die Sprache gilt pro Gerät** wie die Darstellung. „System“ heißt: Deutsch bei deutschsprachigem Browser, sonst Englisch.
- Ton: kurz und verständlich, auf Deutsch in der Du-Form, Englisch in britischer Schreibweise.

## Import von Umsätzen

- **Kein direkter Bankzugriff (API):** Umsätze kommen bewusst nur per CSV-Datei in die App. Die Datei wird im Browser gelesen und nie hochgeladen.
- **PayPal-Abbuchungen** im Kontoauszug sind vorab abgewählt. Die echten Händler stehen in der CSV-Datei aus PayPal, beides zusammen würde doppelt zählen.
- **Bargeldabhebungen** sind vorab abgewählt. Abheben ist noch keine Ausgabe, Barkäufe werden einzeln eingetragen.
- **Kreditkarten-Abrechnungen** sind vorab abgewählt (`src/domain/cardBill.ts`), als Abbuchung im Kontoauszug und als Eingang im Kartenauszug. Die Ausgaben sind die einzelnen Käufe auf der Karte. Mehrdeutige Texte wie „Payment received“ zählen nur in erkannten Kartenauszügen, Gebühren und Zinsen bleiben Ausgaben.
- **Vorschau nach Händlern** (`src/domain/importGroups.ts`): Eine Zuordnung gilt für alle Umsätze eines Händlers, einzelne ändert man nach dem Aufklappen. Unbekannte Händler stehen oben, abgewählte Umsätze unten mit Begründung und lassen sich von Hand wieder auswählen.
- **Doppelte Umsätze** werden gezählt: Zwei gleiche Käufe am selben Tag sind zwei Ausgaben. Als vorhanden gelten nur so viele, wie schon gespeichert sind.
- **Rückfragen nur bei Bedarf:** Währung und Vorzeichen erscheinen nur, wenn die Datei sie offenlässt.
- **Nach dem Import** führt ein Knopf zum neuesten importierten Monat, daneben steht „Import rückgängig machen“. Schließen fragt nach, sobald in der Vorschau etwas geändert wurde.
- **Neue Bankformate** über die Spaltennamen in `src/domain/bankEntries.ts` ergänzen, nicht mit einem eigenen Parser je Bank. Jedes Format bekommt einen Test mit erfundenen Umsätzen, aber echter Kopfzeile.
- **Währung:** Steht sie in der Datei, gilt sie, sonst die Primärwährung, in der Vorschau änderbar. Aus PayPal kommen nur Umsätze in einer Währung. Umsätze in unbekannten Währungen werden nicht übernommen, sondern gezählt und gemeldet.
- **Datum mit Schrägstrich** (`03/04/2026`): Ein Tag über 12 entscheidet für die ganze Datei, sonst typische US-Spalten oder US-Dollar (Monat zuerst).
- **Positive Ausgaben:** Manche Kreditkarten schreiben Ausgaben ohne Minus. Bekannte Formate werden erkannt. Sind mindestens die Hälfte der Umsätze Einnahmen, lässt sich das in der Vorschau umschalten.
- **Vorgemerkte und abgelehnte Umsätze** werden übersprungen, weil sie sich ändern und später doppelt kämen.

## Tests

- **Unit-Tests (Vitest)** für jede Logik in `domain/` und `data/`. Datei liegt neben dem Code: `foo.ts` → `foo.test.ts`.
- **End-to-End-Tests (Playwright)** für kritische Abläufe: Eintrag anlegen/bearbeiten/löschen, Validierung, Budget, Persistenz nach Neuladen. Neue kritische Abläufe bekommen einen E2E-Test.
- **Datenbank-Tests** (`supabase/tests/rls.test.sql`) für jede Änderung an Tabellen oder Zugriffsregeln.
- **Extreme Testdaten:** `npm run dev`, dann `/worst-case.html` öffnen. Die Seite zeigt die echte App mit umschaltbaren Datensätzen (`src/testing/worstCase/`), kommt nicht in den Build und lässt eigene Einträge unberührt. Änderungen an der Oberfläche dort ansehen.
- Testnamen beschreiben das Verhalten auf Deutsch („merkt sich Änderungen offline und lädt sie später hoch“).
- Ein Bugfix beginnt mit einem Test, der den Fehler zeigt.
- Tests niemals abschalten, überspringen oder abschwächen, um die CI grün zu bekommen.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/de/v1.0.0/), klein und in sich abgeschlossen:

```
<typ>(<bereich>): <was, im Imperativ, kleingeschrieben>
```

Typen: `feat`, `fix`, `refactor`, `test`, `docs`, `style`, `chore`, `ci`, `build`, `perf`.
Beispiele: `feat(budget): restbetrag pro kategorie anzeigen` · `fix(form): horizontales scrollen auf dem iphone verhindern`.
Ein Commit = eine logische Änderung. Jeder Commit soll bauen und die Tests bestehen.

## Sicherheit und Secrets

- **Das Repository soll öffentlich werden können.** Keine Namen, E-Mail-Adressen, lokalen Pfade, echten Kontodaten oder Angaben zu genutzten Banken einzelner Personen in Code, Doku, Tests, Screenshots oder Commit-Nachrichten.
- **Keine Secrets im Code oder in Commits.** Konfiguration über `.env` (in `.gitignore`), Vorlage in `.env.example`.
- Im Frontend sind nur öffentliche Werte erlaubt (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). Der `service_role`-Key gehört **nie** ins Frontend oder Repository.
- Der Schutz der Daten liegt in der **Row Level Security** (`supabase/schema.sql`). Jede neue Tabelle braucht RLS-Policies und Tests.
- Nutzereingaben in der Datenbank zusätzlich mit `check`-Constraints begrenzen.

## Datenschutz (DSGVO)

- **Datensparsamkeit:** nur speichern, was die App braucht (E-Mail + eigene Einträge). Keine Analytics, kein Tracking, keine externen Schriften oder CDNs.
- **Speicherort:** Supabase-Projekt in einer EU-Region (z. B. Frankfurt).
- **Betroffenenrechte** müssen in der App erfüllbar bleiben: Export (CSV/JSON) und vollständiges Löschen des Kontos.
- Beim Abmelden werden die lokal gespeicherten Daten vom Gerät entfernt.
- Keine personenbezogenen Daten (E-Mail, Beträge, Notizen) in Logs, Fehlermeldungen an Dritte oder Testdaten aus echten Daten.

## Abhängigkeiten

- Abhängigkeiten aktuell halten: bewusst von Hand mit `npm outdated` und `npm update`, kein Dependabot.
- Vor dem Hinzufügen einer neuen Bibliothek prüfen, ob es ohne geht (YAGNI). Nur gepflegte, verbreitete Pakete.
- `npm audit` darf keine hohen Schwachstellen in Produktionsabhängigkeiten zeigen.
- `typescript` ist auf 6.0.x festgelegt, weil `typescript-eslint` TypeScript 7 noch nicht unterstützt. Anheben, sobald es unterstützt wird.
- `@types/node` passend zur Node-Version der CI (24) halten.

## CI/CD

- **CI** (GitHub Actions, `.github/workflows/ci.yml`) bei jedem Push und Pull Request: Lint, Format, Typen, Unit-Tests, Build, `npm audit`, E2E-Tests, Datenbank-Tests.
- **CD** über GitHub Pages: Die Jobs `build-pages` und `deploy` in `ci.yml` veröffentlichen `main`, wenn alle Prüfungen grün sind. Schlägt nur das Veröffentlichen fehl, reicht „Re-run failed jobs“. Die App läuft dort unter `/<repo-name>/`, deshalb nie absolute Pfade wie `/favicon.svg` im Code: `import.meta.env.BASE_URL` verwenden.
- Supabase-Werte kommen im Deploy aus den Actions-Variablen `VITE_SUPABASE_URL` und `VITE_SUPABASE_ANON_KEY`, nie aus dem Code.
- `main` ist immer auslieferbar. Rote CI wird sofort repariert, nicht ignoriert.

## Definition of Done

Eine Änderung ist fertig, wenn:

1. `npm run check` und `npm run test:e2e` lokal grün sind,
2. neue Logik getestet ist,
3. README/AGENTS.md aktualisiert sind, falls sich Verhalten, Einrichtung oder Regeln ändern,
4. sie auf iPhone-Breite (375 px), am Desktop und im Dunkelmodus gut aussieht,
5. der Owner sie gesehen und freigegeben hat.

## Nützliche Befehle

```bash
npm run dev          # Entwicklungsserver
npm run check        # Lint + Format + Typen + Unit-Tests
npm run test:e2e     # End-to-End-Tests (braucht installiertes Google Chrome)
npm run format       # Code formatieren
npm run rates        # Wechselkurse der EZB aktualisieren
npm run build        # Produktions-Build
```
