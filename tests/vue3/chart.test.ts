// Diagramm kit-chart (#5652): Zeichnen, eigene Arten, Optionen, Zustände, Größe, Barrierefreiheit, Einbinden.
import { mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
// @ts-expect-error JS-Modul ohne Typen
import { mountInseln } from '../../js/mount-inseln.js'
import { kitKomponenten } from '../../vue3/index'
import {
  aktiveBeobachter, gezeichnet, instanz, ladeEinstieg, medienHoerer, montiereChart, norm, option, raeumeAuf, ruhe,
  setzeBreite, stelleUmgebung, svg, svgTexte, tabelle, tooltip, ZWEI_REIHEN,
} from './chart-helfer'
import { eins, sichtbar } from './helfer'

const EINE_REIHE = { beschriftungen: ['Nord', 'Süd'], reihen: [{ name: 'Anteil', werte: [30, 70] }] }
const ZUSTAENDE = ['.kit-chart__fehler', '.kit-chart__laden', '.kit-chart__leer', '.kit-chart__flaeche']
const sichtbareZustaende = () => ZUSTAENDE.filter((sel) => sichtbar(eins(sel)))

beforeEach(() => stelleUmgebung())
afterEach(() => raeumeAuf())

describe('Zeichnen', () => {
  // chart AK1
  test.each(['linie', 'balken'])('AK1 %s zeigt Beschriftungen und Reihennamen im SVG', async (art) => {
    await montiereChart({ art, ...ZWEI_REIHEN })
    await gezeichnet('Jan', 'Feb', 'Umsatz', 'Kosten')
    expect(option().series.map((s: { type: string }) => s.type)).toEqual(art === 'linie' ? ['line', 'line'] : ['bar', 'bar'])
  })

  // chart AK7 (264 px: Platz im Inhalt einer 360 px breiten Seite)
  test('AK7 kreis trennt bei wenig Breite kein kurzes Wort', async () => {
    stelleUmgebung({ breite: 264 })
    const beschriftungen = ['Suche', 'Anzeigen', 'Empfehlung', 'Newsletter']
    await montiereChart({ art: 'kreis', beschriftungen, reihen: [{ name: 'Anteil', werte: [48.5, 26, 17.5, 8] }] })
    await gezeichnet(...beschriftungen)
  })

  // chart AK1
  test('AK1 kreis zeigt die Beschriftungen der ersten Reihe', async () => {
    await montiereChart({ art: 'kreis', ...EINE_REIHE })
    await gezeichnet('Nord', 'Süd')
    expect(option().series[0].type).toBe('pie')
  })

  // chart AK1, Regel „Farben“: Symbol zusätzlich zur Farbe
  test('AK1 die Reihen einer Linie haben verschiedene Symbole', async () => {
    await montiereChart(ZWEI_REIHEN)
    await gezeichnet('Jan')
    const symbole = option().series.map((s: { symbol: string }) => s.symbol)
    expect(new Set(symbole).size).toBe(2)
  })

  // chart AK2
  test('AK2 eine registrierte Art zeichnet mit denselben Props und lädt ihre Teile', async () => {
    const { registriereDiagrammart } = await ladeEinstieg()
    const teile = vi.fn(async () => [(await import('echarts/charts')).LineChart])
    registriereDiagrammart('flaeche', {
      name: 'Flächendiagramm',
      teile,
      optionen: (e: { beschriftungen: string[]; reihen: { name: string; werte: (number | null)[] }[]; formatiere: (w: number) => string }) => ({
        xAxis: { type: 'category', data: e.beschriftungen },
        yAxis: { type: 'value', axisLabel: { formatter: (w: number) => e.formatiere(w) } },
        series: e.reihen.map((r) => ({ type: 'line', name: r.name, data: r.werte, areaStyle: {} })),
      }),
    })
    await montiereChart({ art: 'flaeche', ...ZWEI_REIHEN, beschriftungen: ['2026-12-29', '2026-12-30'], beschriftungFormat: 'datum', format: 'euro' })
    await gezeichnet('29.12.2026', '30.12.2026', '20,00 €')
    expect(teile).toHaveBeenCalled()
    expect(option().series[0].areaStyle).toBeTruthy()
    expect(eins('.kit-chart__flaeche')!.getAttribute('aria-label')).toContain('Flächendiagramm')
  })
})

describe('Optionen', () => {
  // chart AK3
  test.each([
    ['Objekt', (o: object) => o],
    ['JSON-Text', (o: object) => JSON.stringify(o)],
  ])('AK3 als %s überschreiben sie einzelne Werte, ohne sie gilt wieder der Standard', async (_name, form) => {
    const w = await montiereChart({ ...ZWEI_REIHEN, format: 'euro' })
    await gezeichnet('Jan', 'Umsatz')
    const standard = option()

    await w.setProps({ optionen: form({ yAxis: { min: -40 }, series: [{ smooth: true }] }) })
    await vi.waitFor(() => expect(option().yAxis[0].min).toBe(-40))
    await gezeichnet('Jan', 'Feb', 'Umsatz', 'Kosten', '-40,00 €')
    expect(option().series[0].smooth).toBe(true)
    expect(option().series.map((s: { data: unknown }) => s.data)).toEqual(standard.series.map((s: { data: unknown }) => s.data))

    await w.setProps({ optionen: undefined })
    await vi.waitFor(() => expect(option().yAxis[0].min).toBe(standard.yAxis[0].min))
    expect(option().series[0].smooth).toBe(standard.series[0].smooth)
    await gezeichnet('Jan', 'Umsatz')
  })

  // chart AK3, Regel „Props“: Tooltip zeichnet Text statt HTML
  test('AK3 Markup in Namen bleibt im Tooltip Text', async () => {
    const boese = '<img src=x>'
    await montiereChart({ beschriftungen: [boese, 'B'], reihen: [{ name: '<b>Reihe</b>', werte: [7, 8] }] })
    await gezeichnet('B')
    expect(await tooltip(0, '7')).toContain('<b>Reihe</b>')
    expect(document.querySelector('img, .kit-chart b')).toBeNull()
  })
})

describe('Zustände', () => {
  const NULLEN = { beschriftungen: ['a', 'b'], reihen: [{ name: 'R', werte: [0, 0] }] }

  // chart AK6
  test.each([
    ['Fehler vor lädt und leer', { fehler: true, laedt: true }, '.kit-chart__fehler', 'alert'],
    ['Fehler vor Daten', { ...ZWEI_REIHEN, fehler: 'Server antwortet nicht' }, '.kit-chart__fehler', 'alert'],
    ['lädt vor leer', { laedt: true }, '.kit-chart__laden', 'status'],
    ['lädt vor Daten', { ...ZWEI_REIHEN, laedt: true }, '.kit-chart__laden', 'status'],
    ['leer ohne Reihe', {}, '.kit-chart__leer', null],
    ['leer ohne Zahlenwert', { beschriftungen: ['a'], reihen: [{ name: 'R', werte: [null] }] }, '.kit-chart__leer', null],
    ['leer beim Kreis mit Summe 0', { art: 'kreis', ...NULLEN }, '.kit-chart__leer', null],
  ])('AK6 %s: genau ein Zustand', async (_name, props, sel, rolle) => {
    await montiereChart(props)
    await ruhe()
    expect(sichtbareZustaende()).toEqual([sel])
    expect(eins(sel)!.getAttribute('role')).toBe(rolle)
    expect(norm(eins(sel)!.textContent)).not.toBe('')
    if (typeof (props as { fehler?: unknown }).fehler === 'string') expect(eins(sel)!.textContent).toContain('Server antwortet nicht')
  })

  // chart AK6
  test('AK6 Balken mit lauter Nullen sind Daten; der Zustand folgt den Props', async () => {
    const w = await montiereChart({ art: 'balken', ...NULLEN })
    await gezeichnet('a', 'b')
    expect(sichtbareZustaende()).toEqual(['.kit-chart__flaeche'])
    await w.setProps({ laedt: true })
    expect(sichtbareZustaende()).toEqual(['.kit-chart__laden'])
    await w.setProps({ laedt: false })
    await gezeichnet('a', 'b')
    expect(sichtbareZustaende()).toEqual(['.kit-chart__flaeche'])
    await w.setProps({ reihen: [], leerText: 'Noch nichts da' })
    expect(sichtbareZustaende()).toEqual(['.kit-chart__leer'])
    expect(eins('.kit-chart__leer')!.textContent).toContain('Noch nichts da')
  })

  const erwarteFehlerMitTabelle = async (konsole: ReturnType<typeof vi.spyOn>) => {
    await vi.waitFor(() => expect(sichtbareZustaende()).toEqual(['.kit-chart__fehler']))
    expect(norm(eins('.kit-chart__fehler')!.textContent)).not.toBe('')
    expect(konsole).toHaveBeenCalled()
    expect(sichtbar(eins('.kit-chart__daten'))).toBe(true)
    expect(tabelle()[1]).toEqual(['Jan', '10', '5'])
  }

  // chart AK6
  test.each([
    ['ungültiges JSON', { optionen: '{kaputt' }],
    ['unbekannte Art', { art: 'gibtsnicht' }],
  ])('AK6 %s: Fehler, Ursache in der Konsole, Tabelle bleibt', async (_name, props) => {
    const konsole = vi.spyOn(console, 'error').mockImplementation(() => {})
    await montiereChart({ ...ZWEI_REIHEN, ...props })
    await erwarteFehlerMitTabelle(konsole)
  })

  // chart AK6
  test('AK6 ECharts lässt sich nicht laden: Fehler, Tabelle bleibt', async () => {
    const konsole = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.resetModules()
    vi.doMock('echarts/core', () => { throw new Error('Ladefehler im Test') })
    try {
      await montiereChart(ZWEI_REIHEN)
      await erwarteFehlerMitTabelle(konsole)
    } finally {
      vi.doUnmock('echarts/core')
      vi.resetModules()
    }
  })
})

describe('Größe', () => {
  // chart AK7
  test('AK7 das Diagramm folgt der Breite', async () => {
    await montiereChart(ZWEI_REIHEN)
    await gezeichnet('Jan')
    expect(svg()!.getAttribute('width')).toBe('600')
    setzeBreite(360)
    await vi.waitFor(() => expect(svg()!.getAttribute('width')).toBe('360'))
  })

  // chart AK7
  test('AK7 im ausgeblendeten Bereich zeichnet es erst, wenn er sichtbar wird', async () => {
    setzeBreite(0)
    await montiereChart(ZWEI_REIHEN)
    await ruhe(300)
    expect(eins('.kit-chart__flaeche')).not.toBeNull()
    expect(svg()).toBeNull()
    setzeBreite(500)
    await gezeichnet('Jan', 'Umsatz')
    expect(svg()!.getAttribute('width')).toBe('500')
  })
})

describe('Barrierefreiheit', () => {
  // chart AK8
  test('AK8 Bild mit Namen aus Titel und Reihen oder aus der Beschreibung', async () => {
    const w = await montiereChart({ ...ZWEI_REIHEN, titel: 'Umsatz 2026' })
    await gezeichnet('Jan')
    const flaeche = eins('.kit-chart__flaeche')!
    expect(flaeche.getAttribute('role')).toBe('img')
    for (const teil of ['Umsatz 2026', 'Kosten']) expect(flaeche.getAttribute('aria-label')).toContain(teil)
    expect(eins('.kit-chart__titel')!.textContent).toContain('Umsatz 2026')
    await w.setProps({ beschreibung: 'Umsatz steigt' })
    expect(eins('.kit-chart__flaeche')!.getAttribute('aria-label')).toBe('Umsatz steigt')
  })

  // chart AK8
  test('AK8 die aufklappbare Tabelle enthält alle Beschriftungen und Werte', async () => {
    await montiereChart(ZWEI_REIHEN)
    expect(eins('.kit-chart__daten')!.tagName).toBe('DETAILS')
    expect(eins('.kit-chart__daten > .kit-chart__daten-knopf')!.tagName).toBe('SUMMARY')
    const [kopf, ...zeilen] = tabelle()
    expect(kopf.slice(-2)).toEqual(['Umsatz', 'Kosten'])
    expect(zeilen).toEqual([['Jan', '10', '5'], ['Feb', '20', '–']])
  })

  // chart AK8, Regel „Barrierefreiheit“: prefers-reduced-motion
  test.each([[['reduced-motion'], false], [[], true]])('AK8 Medien %j: Animation %s', async (medien, animation) => {
    stelleUmgebung({ medien })
    await montiereChart(ZWEI_REIHEN)
    await gezeichnet('Jan')
    expect(Boolean(option().animation)).toBe(animation)
  })
})

describe('Lebenszyklus', () => {
  // chart AK10
  test('AK10 geänderte Daten zeichnen neu, entfallene Reihen verschwinden', async () => {
    const w = await montiereChart(ZWEI_REIHEN)
    await gezeichnet('Jan', 'Kosten')
    await w.setProps({ beschriftungen: ['Mrz', 'Apr'], reihen: [{ name: 'Gewinn', werte: [1, 2] }] })
    await gezeichnet('Mrz', 'Apr')
    expect(svgTexte()).not.toContain('Jan')
    expect(svgTexte()).not.toContain('Kosten')
    expect(option().series).toHaveLength(1)
    expect(tabelle()[1]).toEqual(['Mrz', '1'])
  })

  // chart AK10
  test('AK10 beim Entfernen werden Instanz und Beobachter freigegeben', async () => {
    const w = await montiereChart(ZWEI_REIHEN)
    await gezeichnet('Jan')
    const chart = instanz()
    expect(chart.isDisposed()).toBeFalsy()
    expect(aktiveBeobachter()).toBeGreaterThan(0)
    w.unmount()
    expect(chart.isDisposed()).toBe(true)
    expect(aktiveBeobachter()).toBe(0)
    expect(medienHoerer()).toBe(0)
  })

  // chart AK10
  test('AK10 Entfernen während des Ladens hinterlässt keinen Beobachter und keinen Fehler', async () => {
    const konsole = vi.spyOn(console, 'error').mockImplementation(() => {})
    const w = await montiereChart(ZWEI_REIHEN)
    w.unmount()
    await ruhe(300)
    expect(aktiveBeobachter()).toBe(0)
    expect(medienHoerer()).toBe(0)
    expect(konsole).not.toHaveBeenCalled()
  })
})

describe('Einbinden', () => {
  // chart AK11
  test('AK11 als Insel neben den übrigen Kit-Komponenten', async () => {
    const { kitChartKomponenten } = await ladeEinstieg()
    const props = JSON.stringify({ art: 'balken', ...ZWEI_REIHEN })
    document.body.innerHTML = `<div data-vue="kit-chart" data-props='${props}'></div><div id="t" data-vue="kit-tabs" data-props='{"defaultValue":"a"}'></div>`
    await mountInseln({ ...kitKomponenten, ...kitChartKomponenten })
    await gezeichnet('Jan', 'Umsatz')
    expect(eins('#t .kit-tabs')).not.toBeNull()
  })

  // chart AK11
  test('AK11 mit dem Plugin geht <kit-chart>', async () => {
    const { KitVue3Chart } = await ladeEinstieg()
    const seite = defineComponent({ template: '<kit-chart v-bind="p" />', setup: () => ({ p: ZWEI_REIHEN }) })
    const w = mount(seite, { attachTo: document.body, global: { plugins: [KitVue3Chart] } })
    await gezeichnet('Jan', 'Umsatz')
    w.unmount()
  })
})
