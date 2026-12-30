# Diagramm (`kit-chart`)

## Zweck
Eine Diagramm-Komponente für alle Apps: Linie, Balken, Kreis auf Basis von Apache ECharts, mit Marken-Farben und deutschen Formaten (#5652). Aufbau wie die übrigen Komponenten ([Vue-3-Kern](vue3-kern-grundlage.md)). Warum ECharts und kein Fork: Entscheidung 0018 im Host `packages_dev`.

## Regeln
### Einstieg und Laden
- Komponente `vue3/components/chart/chart.vue`, eigener Einstieg `vue3/chart.ts`. `vue3/index.ts` bindet das Diagramm nicht ein, weil sonst der Build jeder App ohne `echarts` abbricht.
- `vue3/chart.ts` exportiert `KitChart`, `kitChartKomponenten` (`{ 'kit-chart': Loader }` für `mountInseln`), das Plugin `KitVue3Chart` und `registriereDiagrammart`.
- `echarts` (`^6.1`) ist optionale `peerDependency` und `devDependency`. Es wird nur über `import()` geladen, erst wenn ein Diagramm mit Daten auf der Seite steht. Kein CDN, kein Abruf fremder Server.
- Eingebunden sind nur die genutzten Teile (`echarts/core`, SVG-Renderer, Raster, Tooltip, Legende, je Art das eigene Diagramm), nie das Gesamtpaket `echarts`.

### Props
| Prop | Typ, Standard | Bedeutung |
|---|---|---|
| `art` | Text, `linie` | `linie`, `balken`, `kreis` oder eine registrierte Art |
| `beschriftungen` | `(string \| number)[]`, leer | Text je Punkt, Balken oder Kreisteil |
| `reihen` | `{ name: string, werte: (number \| string \| null)[] }[]`, leer | Datenreihen; der Kreis zeigt die erste. `null` = kein Wert. Text wie `"1234.50"` (Decimal-Felder aus Laravel) gilt als Zahl, anderer Text als kein Wert |
| `titel` | Text | sichtbare Überschrift |
| `beschreibung` | Text | Textbeschreibung für Screenreader; fehlt sie, entsteht sie aus Titel, Art und Reihen |
| `format` | `zahl` (Standard), `prozent`, `euro` | Format der Werte in Achse, Tooltip, Tabelle |
| `nachkommastellen` | Zahl | feste Nachkommastellen; ohne: Euro 2, Zahl und Prozent bis 2 |
| `beschriftungFormat` | `text` (Standard), `datum`, `monat` | `datum`: `2026-12-29` → `29.12.2026`; `monat`: → `Dez. 2026` |
| `optionen` | Objekt oder JSON-Text | ECharts-Optionen, ergänzen und überschreiben die eigenen |
| `hoehe` | Zahl (px), 320 | Höhe der Zeichenfläche |
| `laedt` | Boolean | Zustand „lädt“ |
| `fehler` | Text oder Boolean | Zustand „Fehler“, Text ersetzt die Standardmeldung |
| `leerText` | Text, „Keine Daten vorhanden.“ | Zustand „keine Daten“ |

- `prozent`: 12,5 ergibt `12,5 %` (wie `kit-input-percent`), nicht 0,125.
- Reine Datumsangaben (`JJJJ-MM-TT`, `JJJJ-MM`) gelten als Kalendertag ohne Zeitzone. Was kein Datum ist, bleibt unverändert stehen.
- `optionen` kommen vom eigenen Server und gelten als vertrauenswürdig. Der Tooltip zeichnet Text statt HTML, damit Namen aus Daten kein Markup einschleusen.

### Beschriftungen
- Reicht der Platz an der Kategorienachse nicht, fallen Beschriftungen aus, nie die letzte, weil gerade der jüngste Zeitraum oft einen Zusatz trägt („bis 29.12.“). Abschalten über `optionen`: `xAxis.axisLabel.showMaxLabel: false`.
- Lange Beschriftungen brechen nach 14 Zeichen an Leerzeichen und Bindestrichen um. Geschützte Leerzeichen (U+00A0, U+202F) halten zusammen, solange der Teil in eine Zeile passt.

### Zustände
- Es gilt der erste zutreffende: Fehler, lädt, keine Daten, Diagramm. Es ist immer nur einer sichtbar.
- „Keine Daten“: keine Reihe oder kein einziger Zahlenwert; beim Kreis auch, wenn die Summe 0 ist.
- Lässt sich ECharts nicht laden, sind `optionen` kein gültiges JSON oder ist die `art` unbekannt → Zustand Fehler mit Standardmeldung, Ursache in der Konsole, die Datentabelle bleibt erreichbar.

### Farben
- Aus CSS-Variablen am Element: `--kit-chart-1` bis `--kit-chart-6`, `--kit-chart-text`, `--kit-chart-achse`, `--kit-chart-raster`, `--kit-chart-flaeche`. Die Themes setzen sie aus den Design-Tokens; Quelltext der Komponente ohne Farbwerte. `flaeche` ist der Grund des Tooltips und der Trennlinien zwischen Balken bzw. Kreisteilen, `text` muss darauf lesbar sein (4,5:1).
- `tailwind-dunkel.css` setzt eigene Werte für dunklen Grund; hell bleibende Flächen ([Theme dunkel](theme-dunkel.md)) behalten die hellen. Wechselt der Modus bei offener Seite, zeichnet das Diagramm neu.
- Reihen einer Linie unterscheiden sich zusätzlich durch das Symbol, nicht nur durch die Farbe.

### Barrierefreiheit
- Die Zeichenfläche ist `role="img"` mit der Beschreibung als Name. Darunter steht aufklappbar „Daten als Tabelle“ (`details`) mit denselben Daten und Formaten; `null` erscheint als „–“.
- Bei `prefers-reduced-motion: reduce` ohne Animation.

### Nicht-Ziele
Zwei Werteachsen, Karten, Export als Bild, Vue-2- und Blade-Fassung.

## Akzeptanzkriterien
- **AK1** Gegeben `art="linie"` bzw. `balken` mit zwei Reihen oder `kreis` mit einer, wenn die Komponente mountet, dann steht in `.kit-chart__flaeche` ein SVG mit den Beschriftungen und (Linie, Balken) den Reihennamen in der Legende.
- **AK2** Gegeben eine per `registriereDiagrammart('flaeche', …)` ergänzte Art, wenn `art="flaeche"` gesetzt ist, dann zeichnet die Komponente sie mit denselben Props.
- **AK3** Gegeben `optionen` als Objekt oder als JSON-Text, dann überschreiben sie einzelne eigene Werte und lassen die übrigen stehen; entfällt `optionen`, gilt wieder der Standard.
- **AK4** Gegeben die Formate, dann erscheinen `1.234,5`, `12,5 %`, `1.234,50 €`, `29.12.2026` und `Dez. 2026` in Achse bzw. Tooltip und Tabelle gleich.
- **AK5** Gegeben Theme-Variablen am Element, dann nutzt das Diagramm sie für Reihen, Text und Achsen; im Quelltext unter `vue3/components/chart/` steht kein Farbwert.
- **AK6** Gegeben `laedt`, `fehler`, keine Daten oder ein Ladefehler, dann ist genau der Zustand nach den Regeln sichtbar: `.kit-chart__laden` (`role="status"`), `.kit-chart__fehler` (`role="alert"`), `.kit-chart__leer`.
- **AK7** Gegeben eine Änderung der Breite, dann passt sich das Diagramm an; bei 360 px Breite entsteht kein waagerechtes Scrollen der Seite. In einem ausgeblendeten Bereich zeichnet es erst, wenn er sichtbar wird.
- **AK8** Gegeben ein Diagramm, dann hat die Zeichenfläche `role="img"` und einen Namen, und die Tabelle enthält alle Beschriftungen und Werte.
- **AK9** Gegeben eine Seite ohne Diagramm oder ein Diagramm ohne Daten, dann wird `echarts` nicht geladen; `vue3/index.ts` verweist weder direkt noch über andere Dateien auf `echarts`; keine Datei importiert das Gesamtpaket.
- **AK10** Gegeben geänderte Daten, dann zeichnet das Diagramm neu; beim Entfernen der Komponente werden ECharts-Instanz und Beobachter freigegeben.
- **AK11** Gegeben `<div data-vue="kit-chart" data-props='…'>` und `mountInseln({ ...kitKomponenten, ...kitChartKomponenten })`, dann erscheint das Diagramm; mit `app.use(KitVue3Chart)` geht `<kit-chart>`.
- **AK12** Gegeben beide Themes und die dunkle Datei, dann übersetzen sie und haben Regeln für alle Teile und Variablen; Grafikfarben im dunklen Modus haben mindestens 3:1, Text mindestens 4,5:1 auf Navy.
- **AK13** Gegeben die README, dann stehen dort Einbinden (`npm install echarts`), Props, eigene Arten, weitere ECharts-Teile und die Lizenzen der Fremd-Software.
- **AK14** Gegeben 13 Monate und eine lange letzte Beschriftung, wenn der Platz nicht für alle reicht, dann ist die letzte sichtbar und überdeckt keine andere; `optionen` können das abschalten.
- **AK15** Gegeben eine Beschriftung mit geschütztem Leerzeichen, dann bleibt der verbundene Teil bis 14 Zeichen in einer Zeile, an Achse und Kreis; ist er länger, bricht er am geschützten Leerzeichen um.
