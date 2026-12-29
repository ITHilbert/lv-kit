// ECharts-Optionen von kit-chart: der gemeinsame Teil aller Arten und das Lesen der Prop `optionen`.
import type { EChartsCoreOption } from 'echarts/core'
import type { KitDiagrammEingabe } from './modell'

const LEGENDE_ZEICHEN = 40

/** Lange Namen kürzt nur die Legende, sonst ragt ein einzelner Eintrag bei 360 px aus dem Bild. */
const kuerze = (name: string) => (name.length > LEGENDE_ZEICHEN ? `${name.slice(0, LEGENDE_ZEICHEN - 1)}…` : name)

export function basisOptionen(e: KitDiagrammEingabe, animation: boolean): EChartsCoreOption {
  const mitLegende = e.reihen.length > 1
  return {
    animation,
    // Achsentexte liegen innerhalb dieser Abstände (in ECharts 6 der Ersatz für containLabel).
    grid: { left: 8, right: 12, top: mitLegende ? 44 : 16, bottom: 8, outerBoundsMode: 'same', outerBoundsContain: 'all' },
    legend: { type: 'scroll', show: mitLegende, top: 0, left: 'center', formatter: kuerze },
    // richText: Namen aus Daten erscheinen als Text, nie als HTML.
    tooltip: { renderMode: 'richText', confine: true, valueFormatter: e.formatiere },
  }
}

/** Prop `optionen`: Objekt oder JSON-Text. Wirft bei ungültigem JSON und bei JSON, das kein Objekt ist. */
export function leseOptionen(roh: Record<string, unknown> | string | undefined): EChartsCoreOption | undefined {
  if (typeof roh !== 'string') return roh ?? undefined
  if (roh.trim() === '') return undefined
  const gelesen: unknown = JSON.parse(roh)
  if (gelesen === null || typeof gelesen !== 'object' || Array.isArray(gelesen)) throw new Error('optionen ist kein JSON-Objekt')
  return gelesen as EChartsCoreOption
}
