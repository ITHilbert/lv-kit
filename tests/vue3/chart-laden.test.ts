// kit-chart: Farben nur aus Variablen, echarts nur bei Bedarf und nie als Gesamtpaket (#5652).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { gezeichnet, ladeEinstieg, montiereChart, raeumeAuf, ruhe, setzeVariablen, stelleUmgebung, svg, wechsleMedium, ZWEI_REIHEN } from './chart-helfer'

const kit = resolve(__dirname, '../..')

const geladen = vi.hoisted(() => [] as string[])
vi.mock('echarts', async (original) => { geladen.push('echarts'); return await original<object>() })
vi.mock('echarts/charts', async (original) => { geladen.push('echarts/charts'); return await original<object>() })
vi.mock('echarts/components', async (original) => { geladen.push('echarts/components'); return await original<object>() })
vi.mock('echarts/renderers', async (original) => { geladen.push('echarts/renderers'); return await original<object>() })
// echarts/core fehlt hier: chart-helfer lädt es selbst; ohne Renderer und Diagrammarten zeichnet es nichts.

beforeEach(() => stelleUmgebung())
afterEach(() => raeumeAuf())

function dateien(ordner: string): string[] {
  return readdirSync(ordner).flatMap((name) => {
    const pfad = join(ordner, name)
    return statSync(pfad).isDirectory() ? dateien(pfad) : /\.(ts|js|vue)$/.test(name) ? [pfad] : []
  })
}

const ohneKommentare = (text: string) => text.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '').replace(/(^|\s)\/\/.*$/gm, '$1')

describe('Laden', () => {
  // chart AK9 (muss der erste Test der Datei sein: Module werden je Testdatei nur einmal geladen)
  test('AK9 echarts lädt erst, wenn ein Diagramm mit Daten auf der Seite steht', async () => {
    await import('../../vue3/index')
    await ladeEinstieg()
    const w = await montiereChart({})
    await ruhe(300)
    expect(geladen).toEqual([])

    await w.setProps(ZWEI_REIHEN) // Gegenprobe: Der Zähler greift.
    await gezeichnet('Jan')
    expect(geladen).toContain('echarts/renderers')
    expect(geladen).not.toContain('echarts')
  })

  /** Alle Ziele von import, export … from und import(), auch reine Typ-Importe. */
  const importe = (text: string) =>
    [...ohneKommentare(text).matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"`]([^'"`]+)['"`]/g)].map((m) => m[1])

  function erreichbar(start: string): Set<string> {
    const pakete = new Set<string>()
    const besucht = new Set<string>()
    const offen = [start]
    while (offen.length) {
      const datei = offen.pop()!
      if (besucht.has(datei)) continue
      besucht.add(datei)
      for (const ziel of importe(readFileSync(datei, 'utf8'))) {
        if (!ziel.startsWith('.')) { pakete.add(ziel); continue }
        const basis = resolve(dirname(datei), ziel)
        const treffer = ['', '.ts', '.js', '.vue', '/index.ts'].map((e) => basis + e).find((p) => existsSync(p) && statSync(p).isFile())
        if (!treffer) throw new Error(`${datei}: ${ziel} nicht auflösbar`)
        offen.push(treffer)
      }
    }
    return pakete
  }

  const istEcharts = (ziel: string) => /^(echarts|zrender)(\/|$)/.test(ziel)

  // chart AK9
  test('AK9 vue3/index.ts erreicht echarts über keine Datei, vue3/chart.ts schon', () => {
    const ausIndex = erreichbar(resolve(kit, 'vue3/index.ts'))
    expect(ausIndex).toContain('vue')
    expect([...ausIndex].filter(istEcharts)).toEqual([])
    expect([...erreichbar(resolve(kit, 'vue3/chart.ts'))].filter(istEcharts)).toContain('echarts/core') // Gegenprobe
  })

  // chart AK9
  test('AK9 keine Datei importiert das Gesamtpaket', () => {
    const gesamt = (text: string) => importe(text).filter((ziel) => /^echarts(\/index(\.js)?|\/dist\/.*)?$/.test(ziel))
    // Gegenprobe
    expect(gesamt(`import * as e from 'echarts'\nawait import("echarts")\nimport 'echarts/dist/echarts.js'\nimport('echarts/core')`)).toHaveLength(3)
    const quellen = [...dateien(resolve(kit, 'vue3')), ...dateien(resolve(kit, 'js'))]
    expect(quellen).toContain(resolve(kit, 'vue3/chart.ts'))
    expect(quellen.filter((pfad) => gesamt(readFileSync(pfad, 'utf8')).length)).toEqual([])
  })

  // chart AK9, Regel „Einstieg und Laden“
  test('AK9 echarts ist optionale peerDependency', () => {
    const paket = JSON.parse(readFileSync(resolve(kit, 'package.json'), 'utf8'))
    expect(paket.peerDependencies.echarts).toBe('^6.1')
    expect(paket.peerDependenciesMeta?.echarts?.optional).toBe(true)
    expect(paket.dependencies.echarts).toBeUndefined()
  })
})

describe('Farben', () => {
  const HELL = { 1: '#112233', 2: '#223344', text: '#334455', achse: '#445566', raster: '#556677', flaeche: '#fefefe' }

  // chart AK5
  test('AK5 Reihen, Text, Achse und Raster nutzen die Variablen am Element', async () => {
    setzeVariablen(HELL)
    await montiereChart({ ...ZWEI_REIHEN, art: 'balken' })
    await gezeichnet('Jan')
    const bild = svg()!.outerHTML.toLowerCase()
    for (const name of ['1', '2', 'achse', 'raster'] as const) expect(bild, `--kit-chart-${name}`).toContain(HELL[name])
    const jan = [...svg()!.querySelectorAll('text')].find((t) => t.textContent === 'Jan')!
    expect(jan.getAttribute('fill')).toBe(HELL.text)
  })

  // chart AK5, Regel „Farben“: Moduswechsel bei offener Seite (System oder Klasse der App, theme-dunkel AK5)
  test.each([
    ['System', () => wechsleMedium('prefers-color-scheme', true)],
    ['Klasse dark an <html>', () => document.documentElement.classList.add('dark')],
  ])('AK5 Moduswechsel über %s zeichnet mit den neuen Farben', async (_name, wechsel) => {
    setzeVariablen(HELL)
    await montiereChart(ZWEI_REIHEN)
    await gezeichnet('Jan')
    expect(svg()!.outerHTML).toContain(HELL[1])
    setzeVariablen({ ...HELL, 1: '#abcdef' })
    wechsel()
    await vi.waitFor(() => expect(svg()!.outerHTML.toLowerCase()).toContain('#abcdef'), { timeout: 3000 })
    expect(svg()!.outerHTML).not.toContain(HELL[1])
  })

  const FARBWERT = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\(\s*[\d.]|['"`:]\s*(?:white|black|red|green|blue|gr[ae]y|navy|orange|yellow|purple)\b/gi
  const farbwerte = (text: string) => ohneKommentare(text).match(FARBWERT) ?? []

  // chart AK5
  test('AK5 im Quelltext der Komponente steht kein Farbwert', () => {
    // Gegenprobe
    for (const probe of ["c = '#fff'", 'color: #0062a1;', "'rgba(0, 0, 0, .5)'", "fill: 'white'", 'hsl(200 50% 50%)']) {
      expect(farbwerte(probe), probe).toHaveLength(1)
    }
    for (const probe of ['<template #default>', "'--kit-chart-1'", '// früher #fff', "'transparent'"]) expect(farbwerte(probe), probe).toHaveLength(0)

    const ordner = resolve(kit, 'vue3/components/chart')
    expect(existsSync(join(ordner, 'chart.vue')), 'chart.vue fehlt').toBe(true)
    for (const pfad of dateien(ordner)) expect(farbwerte(readFileSync(pfad, 'utf8')), pfad).toEqual([])
  })
})
