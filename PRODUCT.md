# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Privatpersonen in verschiedenen Ländern, die ihre monatlichen Ausgaben im Blick behalten wollen. Sie tragen Einträge unterwegs am Smartphone ein oder importieren Umsätze aus einer CSV-Datei und wollen danach wissen, wofür ihr Geld in diesem Monat weggeht.

Gemeinsame Konten für Paare oder Haushalte gibt es nicht: Jedes Konto gehört einer Person.

## Product Purpose

Monthwise zeigt, wofür und wie viel man jeden Monat ausgibt.

Erfolg heißt: Nutzer:innen behalten den Überblick und wissen jederzeit, wofür ihr Geld in diesem Monat weggeht. Budgets, Sparziele und Verlauf unterstützen dieses Ziel.

## Positioning

Vier Eigenschaften zusammen machen den Unterschied zu Banking-Apps und anderen Haushaltsbüchern:

- **Privat, ohne Bankzugriff:** kein Banklogin, kein Tracking. Kontoauszüge werden nur im Browser gelesen, ein Konto ist freiwillig.
- **Sofort sehen, wofür:** Die Monatsübersicht beantwortet die Kernfrage auf einen Blick.
- **Schnell erfasst:** Einträge sind in Sekunden gemacht, auch offline.
- **Bank und PayPal vereint:** Der Import führt beide Auszüge zusammen, ohne Ausgaben doppelt zu zählen.

## Operating Context

- Smartphone (als PWA auf dem Homescreen, vor allem iPhone) und Desktop-Browser. Mit Konto werden die Daten zwischen den Geräten synchronisiert.
- Typische Abläufe: Eintrag von Hand erfassen, CSV von Bank oder PayPal importieren und Vorschläge prüfen, Monat ansehen und nach Kategorie filtern, Budgets und Sparziele verfolgen, Einträge suchen.
- Ohne Internet weiter nutzbar. Änderungen werden später hochgeladen.
- Veröffentlicht über GitHub Pages, Login und Datenbank über Supabase.

## Capabilities and Constraints

**Vorhanden:** Einnahmen und Ausgaben, Monatsübersicht mit Vormonatsvergleich, Kategorien mit Monatsbudgets (Warnung ab 80 %), Sparziele, Suche, Verlauf über 6, 12 oder 24 Monate, CSV-Import, Export als CSV und JSON, Hell- und Dunkelmodus, Deutsch und Englisch.

**Dauerhafte Grenzen:**

- Kein direkter Bankzugriff per API. Umsätze kommen nur per CSV oder von Hand in die App, die Datei wird nie hochgeladen.
- PayPal-Abbuchungen im Kontoauszug, Bargeldabhebungen und Kreditkarten-Abrechnungen sind beim Import vorab abgewählt, bleiben aber sichtbar und wählbar.
- Datensparsamkeit: gespeichert werden nur E-Mail und eigene Einträge. Kein Tracking, keine Analytics, keine externen Schriften oder CDNs.
- Export und vollständiges Löschen des Kontos müssen in der App möglich bleiben. Beim Abmelden werden lokale Daten entfernt.

**International nutzbar:** Monthwise soll nicht auf ein Land, eine Sprache oder eine Währung festgelegt sein. Den Anfang machen die Sprachen Deutsch und Englisch sowie die Währungen Euro (EUR), US-Dollar (USD), Britisches Pfund (GBP) und Schweizer Franken (CHF). Beides ist umgesetzt: vier Währungen mit Umrechnung in eine Primärwährung sowie UI-Texte, Zahlen und Daten in beiden Sprachen. Der Import erkennt Bankformate und Händler aus Deutschland, Großbritannien, den USA und der Schweiz, Spaltennamen aber nur auf Deutsch und Englisch. Neue Arbeit soll keine Festlegung auf ein Land einführen: Layouts müssen längere Texte sowie andere Währungen, Zahlen- und Datumsformate aushalten.

**Begriffe (Deutsch / Englisch):** Primärwährung / Primary currency, Eintrag / Entry, Ausgabe / Expense, Einnahme / Income, Kategorie / Category, Monatsbudget / Monthly budget, Sparziel / Savings goal, Einzahlen / Deposit, Entnehmen / Withdraw, Verlauf / Trends.

**Noch offen:** Geschäftsmodell und Preis, welche Sprachen, Währungen und Bankformate nach dem Start folgen.

## Brand Commitments

- Name: **Monthwise**. Leitsatz in der App: „Deine Ausgaben jeden Monat im Blick.“
- App-Icon: `public/favicon.svg`, daraus entstehen alle PNG-Varianten.
- UI-Texte kurz und verständlich, auf Deutsch in der Du-Form, auf Englisch im selben Ton und in britischer Schreibweise. Leitsatz auf Englisch: „Your spending at a glance, every month.“
- Verbindliche Gestaltungsentscheidungen, etwa zu Kategorie-Symbolen, Kategorie-Farben und Tab-Leiste, stehen in `AGENTS.md` unter „Gestaltung“.

## Evidence on Hand

- Funktionsumfang: `README.md`. Regeln und Entscheidungen: `AGENTS.md`.
- Der Zugriffsschutz pro Konto (Row Level Security) wird automatisch getestet: `supabase/tests/rls.test.sql`.
- Im Repository gibt es keine Nutzerzahlen, Kundenstimmen, Presseberichte oder Studien. Solche Angaben nicht erfinden.

## Product Principles

1. **Erst die Antwort, dann die Details.** „Wofür geht mein Geld weg?“ muss ohne Suchen beantwortet sein.
2. **Privatsphäre ist Teil des Produkts.** Keine Funktion darf Banklogin, Tracking oder unnötige Daten voraussetzen.
3. **Erfassen darf nicht aufhalten.** Jeder zusätzliche Schritt beim Eintragen braucht einen guten Grund.
4. **Zahlen müssen stimmen.** Nichts doppelt zählen, Annahmen beim Import sichtbar und änderbar machen.
5. **Ohne Konto und ohne Netz nützlich.** Anmeldung und Internet erweitern die App, sie sind keine Voraussetzung.

## Accessibility & Inclusion

- Echte Buttons und Labels, `aria-label` für Icon-Buttons, ausreichender Kontrast, Bedienung per Tastatur.
- Nutzbar ab 375 px Breite ohne horizontales Scrollen, Eingabefelder mit mindestens 16 px Schrift.
- Reduzierte Bewegung wird berücksichtigt.
- Eine formale Zielstufe wie WCAG AA ist noch nicht festgelegt.
