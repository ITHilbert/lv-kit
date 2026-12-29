// Helfer der Tests zu kit-chart (kein Test). ECharts läuft echt mit SVG-Ausgabe; happy-dom kennt keine Maße und löst
// ResizeObserver nicht aus, beides wird hier gestellt.
import { mount, type VueWrapper } from '@vue/test-utils'
import { resolve } from 'node:path'
import { getInstanceByDom } from 'echarts/core'
import { nextTick } from 'vue'
import { expect, vi } from 'vitest'

export type Reihe = { name: string; werte: (number | null)[] }

// Pfad als Variable: Fehlt die Datei, fällt jeder Test einzeln statt der ganzen Testdatei.
const EINSTIEG = resolve(__dirname, '../../vue3/chart.ts')
export const ladeEinstieg = () => import(/* @vite-ignore */ EINSTIEG)

export const ZWEI_REIHEN = {
  beschriftungen: ['Jan', 'Feb'],
  reihen: [{ name: 'Umsatz', werte: [10, 20] }, { name: 'Kosten', werte: [5, null] }] as Reihe[],
}

// ---- Maße, ResizeObserver, matchMedia ----
let breite = 600
const beobachter = new Set<BeobachterAttrappe>()
const medien = new Map<string, MedienAttrappe>()

class BeobachterAttrappe {
  ziele = new Set<Element>()
  constructor(private rueckruf: ResizeObserverCallback) {}
  observe(ziel: Element) {
    this.ziele.add(ziel)
    beobachter.add(this)
    // Wie im Browser: Die erste Meldung kommt von selbst.
    queueMicrotask(() => this.melde())
  }
  unobserve(ziel: Element) {
    this.ziele.delete(ziel)
    if (!this.ziele.size) beobachter.delete(this)
  }
  disconnect() {
    this.ziele.clear()
    beobachter.delete(this)
  }
  melde() {
    if (!this.ziele.size) return
    const eintraege = [...this.ziele].map((target) => {
      const groesse = [{ inlineSize: breite, blockSize: hoeheVon(target) }]
      return { target, contentRect: target.getBoundingClientRect(), contentBoxSize: groesse, borderBoxSize: groesse }
    })
    this.rueckruf(eintraege as never, this as never)
  }
}

class MedienAttrappe extends EventTarget {
  onchange = null
  hoerer = 0
  constructor(public media: string, public matches: boolean) { super() }
  addEventListener(...p: Parameters<EventTarget['addEventListener']>) { this.hoerer++; super.addEventListener(...p) }
  removeEventListener(...p: Parameters<EventTarget['removeEventListener']>) { this.hoerer--; super.removeEventListener(...p) }
  addListener(f: EventListener) { this.addEventListener('change', f) }
  removeListener(f: EventListener) { this.removeEventListener('change', f) }
}

const hoeheVon = (el: Element) => (breite === 0 ? 0 : parseFloat((el as HTMLElement).style?.height) || 320)

export function stelleUmgebung(start: { breite?: number; medien?: string[] } = {}) {
  breite = start.breite ?? 600
  vi.stubGlobal('ResizeObserver', BeobachterAttrappe)
  vi.stubGlobal('matchMedia', (abfrage: string) => {
    if (!medien.has(abfrage)) medien.set(abfrage, new MedienAttrappe(abfrage, (start.medien ?? []).some((m) => abfrage.includes(m))))
    return medien.get(abfrage)
  })
  for (const name of ['clientWidth', 'offsetWidth'] as const) vi.spyOn(HTMLElement.prototype, name, 'get').mockImplementation(() => breite)
  for (const name of ['clientHeight', 'offsetHeight'] as const) {
    vi.spyOn(HTMLElement.prototype, name, 'get').mockImplementation(function (this: HTMLElement) { return hoeheVon(this) })
  }
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return new DOMRect(0, 0, breite, hoeheVon(this))
  })
}

export function setzeBreite(neu: number) {
  breite = neu
  for (const b of [...beobachter]) b.melde()
}

export const aktiveBeobachter = () => beobachter.size
export const medienHoerer = () => [...medien.values()].reduce((summe, m) => summe + m.hoerer, 0)

export function wechsleMedium(teil: string, matches: boolean) {
  for (const m of medien.values()) {
    if (!m.media.includes(teil)) continue
    m.matches = matches
    m.dispatchEvent(Object.assign(new Event('change'), { matches, media: m.media }))
  }
}

// ---- Mounten ----
let aktiv: VueWrapper | null = null

export async function montiereChart(props: Record<string, unknown>): Promise<VueWrapper> {
  const { KitChart } = await ladeEinstieg()
  aktiv = mount(KitChart, { attachTo: document.body, props }) as VueWrapper
  return aktiv
}

export function raeumeAuf() {
  aktiv?.unmount()
  aktiv = null
  document.body.innerHTML = ''
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('class')
  beobachter.clear()
  medien.clear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
}

// ---- Lesen ----
/** Geschützte Leerzeichen von Intl und das typografische Minus angleichen. */
export const norm = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f\s]+/g, ' ').replace(/\u2212/g, '-').trim()

export const svg = () => document.querySelector<SVGElement>('.kit-chart__flaeche svg')
export const svgTexte = () => [...document.querySelectorAll('.kit-chart__flaeche svg text')].map((t) => norm(t.textContent))

export async function gezeichnet(...texte: string[]) {
  await vi.waitFor(() => {
    expect(svg(), 'kein SVG in .kit-chart__flaeche').not.toBeNull()
    for (const text of texte) expect(svgTexte()).toContain(text)
  }, { timeout: 5000 })
}

/** Genug Zeit, dass ein verbotener Ladevorgang oder eine verbotene Zeichnung sichtbar würde. */
export async function ruhe(ms = 150) {
  await nextTick()
  await new Promise((r) => setTimeout(r, ms))
}

export function instanz() {
  const el = document.querySelector<HTMLElement>('[_echarts_instance_]')
  const gefunden = el && getInstanceByDom(el)
  if (!gefunden) throw new Error('keine ECharts-Instanz im DOM')
  return gefunden
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const option = () => instanz().getOption() as Record<string, any>

/** Zeigt den Tooltip und liefert die Texte, die dadurch hinzukommen. */
export async function tooltip(dataIndex: number, erwartet: string): Promise<string> {
  const vorher = svgTexte().length
  instanz().dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex })
  let text = ''
  await vi.waitFor(() => {
    text = svgTexte().slice(vorher).join(' ')
    expect(text).toContain(erwartet)
  }, { timeout: 3000 })
  return text
}

/** Tabelle als Texte; die erste Zeile ist der Kopf. */
export function tabelle(): string[][] {
  const zeilen = [...document.querySelectorAll('.kit-chart__daten .kit-chart__tabelle tr')]
  return zeilen.map((z) => [...z.querySelectorAll('th, td')].map((c) => norm(c.textContent)))
}

export function setzeVariablen(werte: Record<string, string>) {
  document.head.innerHTML = `<style>.kit-chart { ${Object.entries(werte).map(([n, w]) => `--kit-chart-${n}: ${w};`).join(' ')} }</style>`
}
