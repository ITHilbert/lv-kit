// Eigener Einstieg für das Diagramm (#5652). Nicht in index.ts einbinden: echarts ist optional, ohne das Paket bräche dort
// der Build jeder App ab.
// - KitChart: Komponente · kitChartKomponenten: Loader für mountInseln · KitVue3Chart: Plugin
// - registriereDiagrammart: eigene Art ergänzen
import type { App, Plugin } from 'vue'
import KitChart from './components/chart/chart.vue'
import type { KitLoader } from './index'

export { KitChart }
export { registriereDiagrammart } from './components/chart/arten'
export type { KitChartReihe, KitDiagrammart, KitDiagrammEingabe, KitDiagrammTeile } from './components/chart/modell'
export type { KitChartBeschriftungFormat, KitChartFormat } from './components/chart/formate'

/** Loader für `<div data-vue="kit-chart">`: `mountInseln({ ...kitKomponenten, ...kitChartKomponenten })`. */
export const kitChartKomponenten: Record<'kit-chart', KitLoader> = {
  'kit-chart': () => Promise.resolve({ default: KitChart }),
}

export const KitVue3Chart: Plugin = {
  install(app: App) {
    app.component('kit-chart', KitChart)
  },
}
