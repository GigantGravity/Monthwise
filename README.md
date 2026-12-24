# Monthwise

Moderne Web-App, die zeigt, **wofür** und **wie viel** du jeden Monat ausgibst. Läuft im Browser am Computer und lässt sich auf dem iPhone wie eine App installieren (PWA). Mit Konto werden deine Daten automatisch zwischen allen Geräten synchronisiert.

## Funktionen

- Ausgaben und Einnahmen in Sekunden erfassen (Betrag, Kategorie, Datum, Notiz)
- Gelöschte Einträge lassen sich kurz danach zurückholen
- Monatsübersicht: Ausgaben, Einnahmen, was übrig bleibt, Vergleich zum Vormonat
- Ringdiagramm „Wofür?" mit Anteil jeder Kategorie, Tippen klappt die Einträge der Kategorie auf
- Monatsbudgets pro Kategorie mit Fortschrittsbalken und Warnung, sobald 80 % erreicht sind
- Sparziele (z. B. „Urlaub 1.500 €“) mit Fortschrittsbalken, Buchungsverlauf und auf Wunsch Zieldatum samt nötigem Monatsbetrag; Einzahlungen und Entnahmen erscheinen als Einträge in der Monatsübersicht
- Suche über alle Einträge nach Notiz, Kategorie, Sparziel, Betrag und Zeitraum, mit Summe der Treffer
- Verlauf über 6, 12 oder 24 Monate, aufgeteilt nach Kategorien, mit Ø-Ausgaben und Sparquote
- Eigene Kategorien mit Farbe und eigens gezeichneten Symbolen (alte Emoji-Symbole werden automatisch zugeordnet)
- Hell- und Dunkelmodus: folgt dem System oder per Umschalter in den Einstellungen
- Auf Deutsch und Englisch: folgt der Sprache des Browsers oder per Umschalter in den Einstellungen, Zahlen und Daten passen sich an
- Einträge in Euro, US-Dollar, Pfund und Franken: umgerechnet in deine Primärwährung mit dem EZB-Kurs vom Tag des Eintrags, der Betrag lässt sich an den Kontoauszug anpassen
- Offline nutzbar: Änderungen werden hochgeladen, sobald wieder Internet da ist
- Auch ohne Konto nutzbar (Daten nur auf dem Gerät); beim späteren Anmelden werden die Einträge ins Konto übernommen
- Export als CSV (für Excel), Spaltennamen und Zahlenformat in der gewählten Sprache
- Kontoauszug-Import als CSV aus Deutschland (z. B. Volksbank, Sparkasse, ING, DKB, N26), Großbritannien (z. B. Monzo, Lloyds, Starling), den USA (z. B. Chase, Capital One, American Express) und der Schweiz (z. B. UBS, PostFinance, ZKB) sowie von Revolut, Wise und PayPal, mit Kategorie-Vorschlägen je Händler, Dublettenerkennung und Rückgängig; PayPal-Abbuchungen und Kreditkarten-Abrechnungen im Bankauszug werden nicht doppelt gezählt; die Datei wird nur im Browser gelesen

- Konto mit E-Mail und Passwort, vergessenes Passwort per E-Mail zurücksetzen
- Datenschutz: Export (CSV/JSON), Konto samt allen Daten löschen (ohne Konto die Daten auf dem Gerät), lokale Daten werden beim Abmelden entfernt
- Sicherung in einer Datei speichern und wiederherstellen, Vorhandenes bleibt dabei unverändert

## Technik

React + TypeScript + Vite, Tailwind CSS, Recharts, `vite-plugin-pwa`. Login und Datenbank über [Supabase](https://supabase.com) (kostenloser Plan reicht). Jede:r sieht nur die eigenen Daten (Row Level Security), Änderungen kommen per Realtime sofort auf den anderen Geräten an.

Projektstruktur, Code-Regeln und Arbeitsweise: siehe **[AGENTS.md](AGENTS.md)**.

## Sind meine Daten bei Supabase sicher?

- Der Schlüssel im Frontend (`anon key`) ist absichtlich öffentlich. Geschützt werden die Daten durch **Row Level Security** in der Datenbank: Jede Zeile gehört einem Konto, und nur dieses Konto kann sie lesen, ändern oder löschen. Nicht angemeldete Zugriffe sind komplett gesperrt.
- Einträge können nur auf eigene Kategorien verweisen, Eingaben sind in der Datenbank begrenzt (Länge, Format, Betrag).
- Diese Regeln werden automatisch getestet (`supabase/tests/rls.test.sql`), auch in der CI.
- Verbindungen laufen verschlüsselt (HTTPS), Passwörter speichert Supabase nur als Hash.
- Wähle beim Anlegen des Supabase-Projekts eine **EU-Region** (z. B. Frankfurt).

## Lokal starten

```bash
npm install
npm run dev
```

Ohne Supabase-Zugangsdaten läuft die App **nur lokal in diesem Browser** (praktisch zum Ausprobieren, aber ohne Sync).

**Vor dem Veröffentlichen am Smartphone testen:** `npm run dev -- --host` starten und am Smartphone im selben WLAN die Adresse hinter „Network“ öffnen, am besten mit „Ohne Konto nutzen“. Weil die Verbindung kein https ist, lassen sich dort keine Sparziele bebuchen und die App läuft nicht offline.

## Synchronisierung einrichten (Supabase, einmalig ca. 5 Minuten)

1. Auf [supabase.com](https://supabase.com) kostenlos registrieren und ein **neues Projekt** anlegen, Region **Frankfurt (eu-central-1)**.
2. Im Projekt links **SQL Editor** öffnen, den Inhalt von [`supabase/schema.sql`](supabase/schema.sql) einfügen und auf **Run** klicken.
3. Unter **Project Settings → API** die **Project URL** und den **anon public key** kopieren.
4. Im Projektordner die Datei `.env.example` nach `.env` kopieren und die beiden Werte eintragen.
5. Optional: Unter **Authentication → Sign In / Providers → Email** „Confirm email" ausschalten, dann musst du nach der Registrierung keine Bestätigungs-Mail anklicken.
6. Unter **Authentication → Sign In / Providers → Email** dieselben Passwortregeln wie in der App einstellen: **Minimum password length** `8` und **Password requirements** „Lowercase, uppercase letters and digits“, dann **Save**. So gelten die Regeln auch, wenn jemand die App umgeht.
7. `npm run dev` neu starten, Konto anlegen, fertig.

**Nach einem Update:** Wenn sich `supabase/schema.sql` geändert hat (zuletzt: neue Spalte `target_date` in `savings_goals`), die Datei **vor dem Veröffentlichen** erneut im SQL Editor ausführen. Das ist unschädlich, bestehende Daten bleiben erhalten. Sonst kann die neue App-Version nicht synchronisieren.

## Online stellen (damit das iPhone die App erreicht)

Die App wird über **GitHub Pages** veröffentlicht. Der Workflow `.github/workflows/ci.yml` baut und veröffentlicht `main` automatisch, sobald alle Tests grün sind.

Einmalig einrichten:

1. Im Repo unter **Settings → Pages** bei **Source** „**GitHub Actions**" wählen. Bei einem privaten Repo braucht das GitHub Pro (oder Team/Enterprise).
2. Unter **Settings → Secrets and variables → Actions → Variables** die Variablen `VITE_SUPABASE_URL` und `VITE_SUPABASE_ANON_KEY` anlegen. Ohne sie läuft die App nur lokal auf dem Gerät, ohne Sync.
3. Nach dem nächsten Push auf `main` ist die App unter `https://<github-name>.github.io/<repo-name>/` erreichbar.
4. In Supabase unter **Authentication → URL Configuration** diese Adresse als **Site URL** eintragen. Dorthin führen die Links aus den E-Mails zum Bestätigen des Kontos und zum Zurücksetzen des Passworts. Wer diese Links auch lokal testen will, ergänzt `http://localhost:5173/` unter **Redirect URLs**.

Hinweis: Die veröffentlichte Seite ist immer öffentlich erreichbar, auch wenn das Repo privat ist. Deine Daten sind trotzdem geschützt, weil man sich anmelden muss und Row Level Security nur eigene Daten freigibt.

## Auf dem iPhone installieren

1. Die GitHub-Pages-Adresse in **Safari** öffnen
2. **Teilen** → **Zum Home-Bildschirm**
3. Mit demselben Konto anmelden wie am Computer

## Tests und Code-Qualität

```bash
npm run check      # ESLint, Prettier, TypeScript, Unit-Tests (Vitest)
npm run test:e2e   # End-to-End-Tests mit Playwright (nutzt dein installiertes Google Chrome)
```

**Datenbank-Tests** (optional lokal, laufen immer in der CI): mit einem leeren Postgres (z. B. per Docker `docker run -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:17`):

```bash
psql -h localhost -U postgres -v ON_ERROR_STOP=1 -f supabase/tests/supabase-stub.sql -f supabase/schema.sql -f supabase/tests/rls.test.sql
```

## CI/CD

- **CI:** GitHub Actions prüft jeden Push und Pull Request (Lint, Format, Typen, Unit-, E2E- und Datenbank-Tests, Build, `npm audit`).
- **CD:** Nach grüner CI wird `main` automatisch auf GitHub Pages veröffentlicht.
- **Abhängigkeiten:** Updates werden von Hand eingespielt (`npm outdated`, `npm update`).

## Wechselkurse

Die App liefert die Referenzkurse der Europäischen Zentralbank ab 2015 selbst aus (`src/data/exchangeRates.json`) und fragt keinen fremden Dienst an. Für ältere Einträge gilt der erste Kurs von 2015, am Wochenende der letzte davor.

- Der CI-Workflow holt die Kurse vor jedem Veröffentlichen neu und läuft dafür zusätzlich werktags nach 16 Uhr (UTC 16:30).
- GitHub schaltet zeitgesteuerte Workflows in öffentlichen Repos nach 60 Tagen ohne Aktivität ab. Dann unter **Actions** wieder einschalten.
- Datei im Repo von Hand aktualisieren: `npm run rates`

## Icons neu erzeugen

Das Icon wird nur in `public/favicon.svg` gepflegt. Alle PNG-Varianten (iPhone, Android) daraus erzeugen:

```bash
npm run icons
```
