# Prüfung: chart — 2026-12-29
Geprüft: `main...task/chart` (62eaa6e0). „Browser“ = eigener Headless Chrome auf Host-Seite `/ui-kit-vue3` (Bootstrap-Theme); „Browser Tailwind“ = Vite-Build von `vue3/chart.ts` mit `tailwind.css` und `tailwind-dunkel.css` im Scratchpad. „Test“ = `npx vitest run tests/vue3/chart*.test.ts`, grün.

| Kriterium / Aussage (Zitat) | Ergebnis | Nachweis |
|---|---|---|
| AK1 „steht in `.kit-chart__flaeche` ein SVG mit den Beschriftungen“ (Linie, Balken, Kreis) | bestanden | Browser: SVG-Texte Monate bzw. Kanäle; Test AK1. Bei wenig Platz lässt die Achse jede zweite Beschriftung weg (`hideOverlap`), Tabelle und Tooltip haben alle |
| AK1 „(Linie, Balken) den Reihennamen in der Legende“ | bestanden | Browser: Umsatz, Kosten |
| AK2 „dann zeichnet die Komponente sie mit denselben Props“ | bestanden | Test AK2 mit echtem ECharts, eigene Teile, Datum und Euro |
| AK3 „Objekt oder als JSON-Text … überschreiben sie einzelne eigene Werte und lassen die übrigen stehen“ | bestanden | Test AK3 beide Formen; Browser: `yAxis.min` 5000 wirkt, Format und Reihen bleiben |
| AK3 „entfällt `optionen`, gilt wieder der Standard“ | bestanden | Browser: Achse wieder ab 0 € |
| AK4 Formate „in Achse bzw. Tooltip und Tabelle gleich“ | bestanden | Test AK4, auch zwei fremde Zeitzonen; Browser: Tooltip „Sept. 2026 / 9.900 € / –“, Tabelle gleich |
| AK5 „nutzt das Diagramm sie für Reihen, Text und Achsen“ | bestanden | Browser: SVG enthält die Theme-Farben, auch über verschachteltes `var()` |
| AK5 „im Quelltext … steht kein Farbwert“ | bestanden | Test mit Gegenprobe; gelesen |
| AK6 „genau der Zustand nach den Regeln sichtbar“, Rollen | bestanden | Test AK6 (Reihenfolge, Kreis Summe 0); Browser: lädt, leer, Fehler |
| Regel „Ladefehler, ungültiges JSON, unbekannte Art → Fehler …, Ursache in der Konsole, die Datentabelle bleibt erreichbar“ | bestanden | Browser: JSON und Art, danach Erholung mit gültigen Werten; Ladefehler: Test |
| AK7 „Änderung der Breite, dann passt sich das Diagramm an“ | bestanden | Browser: 442 → 249 px, SVG gleich Fläche |
| AK7 „bei 360 px … kein waagerechtes Scrollen“ | bestanden | Browser: scrollWidth 345 bei 360, auch mit 8 Reihen und langen Namen |
| AK7 „ausgeblendeten Bereich zeichnet es erst, wenn er sichtbar wird“ | bestanden | Browser: `display:none` ohne SVG, danach gezeichnet |
| AK8 „`role="img"` und einen Namen“ | bestanden | Browser: „Umsatz und Kosten: Liniendiagramm mit Umsatz, Kosten“ |
| AK8 „Tabelle enthält alle Beschriftungen und Werte“, `null` als „–“ | bestanden | Browser: drei Tabellen vollständig |
| Regel „Bei `prefers-reduced-motion: reduce` ohne Animation“ | teilweise | Test prüft nur die ECharts-Option `animation`, Bewegung im Browser nicht beobachtet |
| AK9 „Seite ohne Diagramm oder … ohne Daten, dann wird `echarts` nicht geladen“ | bestanden | Browser: Startseite lädt keinen der vier Chunks; ohne Daten: Test AK9 |
| AK9 „`vue3/index.ts` verweist weder direkt noch über andere Dateien auf `echarts`“ | bestanden | Test mit Gegenprobe (Importgraph) |
| AK9 „keine Datei importiert das Gesamtpaket“, nur genutzte Teile | bestanden | Test; Vite-Build: je Art ein eigener Chunk (16 bis 27 KB) |
| Regel „Kein CDN, kein Abruf fremder Server“ | bestanden | Browser: keine fremde Anfrage |
| AK10 „geänderte Daten, dann zeichnet das Diagramm neu“ | bestanden | Test AK10; Browser: neue Reihen und Art |
| AK10 „ECharts-Instanz und Beobachter freigegeben“ | bestanden | Test (`isDisposed`, 0 Beobachter, 0 Medien-Hörer), auch beim Entfernen während des Ladens |
| AK11 Insel mit `mountInseln` | bestanden | Test mit echtem `mount-inseln.js` |
| AK11 „mit `app.use(KitVue3Chart)` geht `<kit-chart>`“ | bestanden | Browser: Host nutzt das Plugin |
| AK12 „übersetzen sie und haben Regeln für alle Teile und Variablen“ | bestanden | Test AK12; Browser Tailwind |
| AK12 „mindestens 3:1, Text mindestens 4,5:1 auf Navy“ | bestanden | Test rechnet 6 Reihen, Achse, Text; Browser Tailwind liefert dieselben Farben |
| Regel „hell bleibende Flächen behalten die hellen“, „Wechselt der Modus …, zeichnet das Diagramm neu“ | bestanden | Browser Tailwind: Systemwechsel hell → dunkel zeichnet neu, `.kit-card` bleibt hell; Klasse an `<html>` im Host |
| Regel „Reihen einer Linie unterscheiden sich zusätzlich durch das Symbol“ | bestanden | Browser: Kreis, Quadrat, Dreieck, Raute |
| AK13 README | bestanden | Test und gelesen: Einbinden, Props, Arten, Teile, Lizenzen |
| Nicht-Ziele | bestanden | nicht gebaut |

## Sicherheit
Tooltip im Modus `richText`; Markup in Reihennamen erzeugt kein Element (Browser und Test). `optionen` gilt laut Spec als vertrauenswürdig, die README warnt vor Nutzereingaben. Keine Route, keine Rechte, kein Upload betroffen.

## Regressionen
- Vitest: 9 Dateien, 98 Tests grün (4x chart, design-tokens, theme-dunkel, themes-build, typecheck, inseln).
- PHP: Vue3QuelltextTest, Vue3TailwindLayerTest: 12 Tests grün.
- Browser ohne Konsolenfehler außer den absichtlich ausgelösten. Im Laravel-Log nur zwei Blade-Fehler von 10:51 zur Beispielseite, vor diesem Lauf; die Seite antwortet jetzt mit 200.

## Funde: 0 muss, 0 sollte, 3 kann
- kann: Kreis bei 360 px zerlegt Wörter über 14 Zeichen doppelt („Krankenhausv / er / waltung“) — `umbrich()` in `thema.ts` trennt nach 14 Zeichen, ECharts bricht danach noch einmal um (`overflow: 'break'`).
- kann: Den Moduswechsel zur Laufzeit bemerkt das Diagramm nur über das System oder Attribute an `<html>` (`zeichner.ts`); schaltet eine App `dark` an `<body>` oder einem Kasten, bleibt die alte Farbe bis zum nächsten Zeichnen. README nennt die Grenze, die Spec nicht. Aus dem Code gelesen, nicht ausgelöst.
- kann: Hell hat Reihe 3 (Cyan `#2ba8db`) auf Weiß rechnerisch rund 2,7:1, unter 3:1. Die Spec verlangt 3:1 nur dunkel.

## Neue Tasks: keine
## Fazit: freigegeben
