// Typen von kit-chart. Nur Typ-Importe aus echarts, damit das Laden beim Zeichner bleibt.
import type { EChartsCoreOption, use } from 'echarts/core'

/** Reihe, wie die App sie übergibt; Zahlen dürfen Text sein („1234.50“). */
export type KitChartReihe = { name: string; werte: (number | string | null)[] }

/** Was eine Diagrammart bekommt: fertige Texte und bereinigte Werte. */
export type KitDiagrammEingabe = {
  /** Beschriftungen im gewählten Format, eine je Wert. */
  beschriftungen: string[]
  reihen: { name: string; werte: (number | null)[] }[]
  /** Wert im gewählten Format, z. B. `1.234,50 €`; kein Wert ergibt „–“. */
  formatiere: (wert: unknown) => string
}

export type KitDiagrammTeile = Extract<Parameters<typeof use>[0], unknown[]>

export type KitDiagrammart = {
  /** Name für die Textbeschreibung, z. B. „Liniendiagramm“. */
  name: string
  /** Lädt die ECharts-Teile der Art (Reihentyp, Komponenten). */
  teile?: () => Promise<KitDiagrammTeile>
  /** ECharts-Optionen; Raster, Tooltip, Legende und Farben setzt das Kit vorher. */
  optionen: (eingabe: KitDiagrammEingabe) => EChartsCoreOption
  /** Zeigt nur die erste Reihe als Teile eines Ganzen; Summe 0 gilt als „keine Daten“. */
  teileEinesGanzen?: boolean
}
