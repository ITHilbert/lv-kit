// Diagrammarten von kit-chart: Linie, Balken, Kreis und die der App (registriereDiagrammart).
import { shallowReactive } from 'vue'
import type { KitDiagrammart, KitDiagrammEingabe } from './modell'

// Vier Symbole bei sechs Farben: Erst die 13. Reihe gleicht einer anderen in beidem.
const SYMBOLE = ['circle', 'rect', 'triangle', 'diamond']

const achsen = (e: KitDiagrammEingabe) => ({
  xAxis: { type: 'category', data: e.beschriftungen },
  yAxis: { type: 'value', axisLabel: { formatter: (wert: number) => e.formatiere(wert) } },
})

const linie: KitDiagrammart = {
  name: 'Liniendiagramm',
  teile: async () => (await import('./teile-linie')).default,
  optionen: (e) => ({
    ...achsen(e),
    tooltip: { trigger: 'axis' },
    series: e.reihen.map((reihe, i) => ({ type: 'line', name: reihe.name, data: reihe.werte, symbol: SYMBOLE[i % SYMBOLE.length] })),
  }),
}

const balken: KitDiagrammart = {
  name: 'Balkendiagramm',
  teile: async () => (await import('./teile-balken')).default,
  optionen: (e) => ({
    xAxis: { ...achsen(e).xAxis, z: 3 }, // Über den Balken, sonst schneidet deren Trennlinie Lücken in die Achse.
    yAxis: achsen(e).yAxis,
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    series: e.reihen.map((reihe) => ({
      type: 'bar',
      name: reihe.name,
      // Rund ist das Ende des Balkens; bei negativen Werten liegt es unten.
      data: reihe.werte.map((wert) => (wert !== null && wert < 0 ? { value: wert, itemStyle: { borderRadius: [0, 0, 4, 4] } } : wert)),
    })),
  }),
}

const kreis: KitDiagrammart = {
  name: 'Kreisdiagramm',
  teileEinesGanzen: true,
  teile: async () => (await import('./teile-kreis')).default,
  optionen: (e) => ({
    tooltip: { trigger: 'item' },
    series: e.reihen.map((reihe) => ({
      type: 'pie',
      name: reihe.name,
      data: reihe.werte.map((value, i) => ({ value, name: e.beschriftungen[i] })),
    })),
  }),
}

// Reaktiv: Ein Diagramm, das vor dem Registrieren seiner Art gemountet wurde, zeichnet danach.
const arten = shallowReactive(new Map<string, KitDiagrammart>([['linie', linie], ['balken', balken], ['kreis', kreis]]))

/** Ergänzt eine Diagrammart oder ersetzt eine vorhandene; `<kit-chart art="…">` kennt sie danach unter diesem Schlüssel. */
export function registriereDiagrammart(schluessel: string, art: KitDiagrammart): void {
  arten.set(schluessel, art)
}

export const diagrammart = (schluessel: string): KitDiagrammart | undefined => arten.get(schluessel)
