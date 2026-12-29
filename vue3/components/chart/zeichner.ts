// Zeichnet das Diagramm in die Fläche: lädt ECharts bei Bedarf, folgt Größe, Daten und Farbmodus, gibt alles wieder frei.
import type { EChartsCoreOption, EChartsType } from 'echarts/core'
import { onBeforeUnmount, ref, toRaw, watch, type Ref } from 'vue'
import type { KitDiagrammart, KitDiagrammEingabe } from './modell'
import { basisOptionen } from './optionen'
import { baueThema, leseFarben } from './thema'

export type Zeichnung = { art: KitDiagrammart; eingabe: KitDiagrammEingabe; optionen?: EChartsCoreOption }

const reduzierteBewegung = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** `flaeche` steht nur im DOM, wenn es etwas zu zeichnen gibt. Liefert, ob Laden oder Zeichnen gescheitert ist. */
export function useZeichner(flaeche: Ref<HTMLElement | null>, zeichnung: Ref<Zeichnung | null>) {
  const gescheitert = ref(false)
  let instanz: EChartsType | null = null
  /** Farben der Instanz als Text; das Thema steht ab init() fest. */
  let farbstand = ''
  /** Zählt Zeichenläufe: Nach dem Laden zeichnet nur noch der jüngste. */
  let lauf = 0
  let loeseBeobachter = () => {}

  function verwerfeInstanz() {
    instanz?.dispose()
    instanz = null
  }

  async function zeichne() {
    const element = flaeche.value
    const auftrag = zeichnung.value
    // Ausgeblendet (Breite 0): Der ResizeObserver meldet sich, sobald die Fläche sichtbar wird.
    if (!element || !auftrag || (!instanz && !element.clientWidth)) return
    const meiner = ++lauf
    try {
      const [{ init, use }, teile] = await Promise.all([import('./echarts-kern'), auftrag.art.teile?.()])
      if (meiner !== lauf) return
      if (teile) use(teile)

      const farben = leseFarben(element)
      const neuerStand = JSON.stringify(farben)
      if (neuerStand !== farbstand) verwerfeInstanz()
      if (!instanz) {
        if (!element.clientWidth) return
        instanz = init(element, baueThema(farben), { renderer: 'svg', locale: 'DE' })
        farbstand = neuerStand
      }
      // ECharts führt die drei Schichten zusammen; erst die letzte zeichnet.
      instanz.setOption(basisOptionen(auftrag.eingabe, !reduzierteBewegung()), { notMerge: true, lazyUpdate: true })
      instanz.setOption(auftrag.art.optionen(auftrag.eingabe), { lazyUpdate: true })
      instanz.setOption(toRaw(auftrag.optionen) ?? {})
    } catch (ursache) {
      if (meiner !== lauf) return
      console.error('[kit-chart] Das Diagramm lässt sich nicht zeichnen:', ursache)
      gescheitert.value = true
    }
  }

  function passeAn() {
    if (!instanz) void zeichne()
    else if (flaeche.value?.clientWidth) instanz.resize()
  }

  /** Farbmodus gewechselt? Am <html> ändert sich auch anderes, daher entscheiden die Farben. */
  function pruefeFarben() {
    if (instanz && flaeche.value && JSON.stringify(leseFarben(flaeche.value)) !== farbstand) void zeichne()
  }

  function beobachte(element: HTMLElement) {
    const groesse = new ResizeObserver(passeAn) // Die erste Meldung kommt von selbst und zeichnet.
    groesse.observe(element)
    const modusApp = new MutationObserver(pruefeFarben)
    modusApp.observe(document.documentElement, { attributes: true })
    const modusSystem = window.matchMedia('(prefers-color-scheme: dark)')
    modusSystem.addEventListener('change', pruefeFarben)
    loeseBeobachter = () => {
      groesse.disconnect()
      modusApp.disconnect()
      modusSystem.removeEventListener('change', pruefeFarben)
    }
  }

  function gibFrei() {
    lauf++
    loeseBeobachter()
    loeseBeobachter = () => {}
    verwerfeInstanz()
  }

  watch(flaeche, (element) => {
    gibFrei()
    if (element) beobachte(element)
  }, { flush: 'post' })

  watch(zeichnung, () => {
    gescheitert.value = false // Neue Daten oder Optionen: neuer Versuch.
    void zeichne()
  }, { flush: 'post' })

  onBeforeUnmount(gibFrei)

  return { gescheitert, zeichne }
}
