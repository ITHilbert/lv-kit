// kit-chart in den Themes und in der README (#5652). Kontraste gerechnet wie in theme-dunkel.test.ts.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, test } from 'vitest'

const kit = resolve(__dirname, '../..')
const themen = resolve(kit, 'vue3/themes')
const NAVY = '#073259'
const TEILE = ['titel', 'flaeche', 'laden', 'fehler', 'leer', 'daten', 'daten-knopf', 'tabelle']
const REIHENFARBEN = ['1', '2', '3', '4', '5', '6']
const VARIABLEN = [...REIHENFARBEN, 'text', 'achse', 'raster', 'flaeche']

const laden = (name: string) => import(/* @vite-ignore */ name)
const lesen = (pfad: string) => readFileSync(resolve(kit, pfad), 'utf8')
const ohneKommentare = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

async function tailwind(...dateien: string[]): Promise<string> {
  const { compile } = await laden('@tailwindcss/node')
  const quelle = ['tailwindcss', ...dateien].map((d) => `@import "${d}";`).join('\n')
  return (await compile(quelle, { base: themen, onDependency: () => {} })).build([])
}

async function bootstrap(): Promise<string> {
  const sass = await laden('sass')
  return sass.compileString('@import "bootstrap/scss/bootstrap";\n@import "bootstrap5";', {
    loadPaths: [resolve(kit, 'node_modules'), themen],
    silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'mixed-decls', 'if-function'] as never,
    quietDeps: true,
    logger: sass.Logger.silent,
  }).css
}

const fehlendeTeile = (css: string) => TEILE.filter((t) => !new RegExp(`\\.kit-chart__${t}(?![\\w-])`).test(css))
const fehlendeVariablen = (css: string) => VARIABLEN.filter((v) => !new RegExp(`--kit-chart-${v}\\s*:`).test(css))

function leuchtdichte(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const k = parseInt(hex.slice(i, i + 2), 16) / 255
    return k <= 0.04045 ? k / 12.92 : ((k + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function kontrast(a: string, b: string): number {
  const [hell, dunkel] = [leuchtdichte(a), leuchtdichte(b)].sort((x, y) => y - x)
  return (hell + 0.05) / (dunkel + 0.05)
}

/** Wert einer Variable aus der dunklen Datei, Verweise bis zum Farbwert aufgelöst. */
function dunkleFarbe(name: string): string {
  const css = ohneKommentare(lesen('vue3/themes/tailwind-dunkel.css') + lesen('css/ith-tokens.css'))
  const wert = css.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6}\\b|var\\((--[a-z0-9-]+)\\))`, 'i'))
  if (!wert) throw new Error(`Variable ${name} fehlt`)
  return wert[2] ? dunkleFarbe(wert[2]) : wert[1]
}

describe('Themes', () => {
  // chart AK12
  test.each([
    ['tailwind.css', () => tailwind('./tailwind.css')],
    ['bootstrap5.scss', bootstrap],
  ])('AK12 %s übersetzt und hat Regeln für alle Teile und Variablen', async (_name, uebersetzen) => {
    expect(fehlendeTeile('.kit-chart__daten-knopf {}')).toContain('daten') // Gegenprobe
    const css = ohneKommentare(await uebersetzen())
    expect(fehlendeTeile(css)).toEqual([])
    expect(fehlendeVariablen(css)).toEqual([])
  })

  // chart AK12
  test('AK12 tailwind-dunkel.css setzt alle Variablen und lässt helle Flächen aus', async () => {
    expect(await tailwind('./tailwind.css', './tailwind-dunkel.css')).toMatch(/--kit-chart-1\s*:/)
    const dunkel = ohneKommentare(lesen('vue3/themes/tailwind-dunkel.css')).split('@variant dark')[1]
    const regeln = [...dunkel.matchAll(/([^{}]+)\{([^{}]*)/g)].filter(([, , inhalt]) => /--kit-chart-[\w-]+\s*:/.test(inhalt))
    expect(fehlendeVariablen(regeln.map(([, , inhalt]) => inhalt).join('\n'))).toEqual([])
    for (const [, selektor] of regeln) {
      for (const flaeche of ['.kit-card *', '.kit-dialog__content *', '.kit-accordion__item *', '.bg-white:not([class*="dark:bg-"]) *', '[data-kit-hell] *']) {
        expect(selektor).toContain(flaeche)
      }
    }
  })

  // chart AK12
  test.each([...REIHENFARBEN, 'achse'])('AK12 --kit-chart-%s hebt sich im dunklen Modus von Navy ab', (name) => {
    expect(kontrast(dunkleFarbe(`--kit-chart-${name}`), NAVY)).toBeGreaterThanOrEqual(3)
  })

  // chart AK12
  test('AK12 --kit-chart-text ist im dunklen Modus auf Navy lesbar', () => {
    expect(kontrast(dunkleFarbe('--kit-chart-text'), NAVY)).toBeGreaterThanOrEqual(4.5)
  })
})

describe('README', () => {
  /** Abschnitt des Diagramms: ab seiner Überschrift bis zur nächsten gleich- oder höherrangigen. */
  function abschnitt(): string {
    const zeilen = lesen('README.md').split('\n')
    const start = zeilen.findIndex((z) => /^#{2,4} .*(kit-chart|Diagramm)/.test(z))
    if (start < 0) throw new Error('README hat keinen Abschnitt zum Diagramm')
    const rang = zeilen[start].match(/^#+/)![0].length
    let imCode = false
    const laenge = zeilen.slice(start + 1).findIndex((z) => {
      if (z.trimStart().startsWith('```')) imCode = !imCode
      return !imCode && new RegExp(`^#{1,${rang}} `).test(z)
    })
    return zeilen.slice(start, laenge < 0 ? undefined : start + 1 + laenge).join('\n')
  }

  // chart AK13
  test('AK13 nennt Einbinden, alle Props, eigene Arten und weitere ECharts-Teile', () => {
    const text = abschnitt()
    for (const teil of ['npm install echarts', 'vue3/chart', 'kitChartKomponenten', 'KitVue3Chart', 'registriereDiagrammart(', 'teile']) {
      expect(text).toContain(teil)
    }
    const props = ['art', 'beschriftungen', 'reihen', 'titel', 'beschreibung', 'format', 'nachkommastellen', 'beschriftungFormat', 'optionen', 'hoehe', 'laedt', 'fehler', 'leerText']
    expect(props.filter((p) => !text.includes(`\`${p}\``))).toEqual([])
  })

  // chart AK13
  test('AK13 nennt die Lizenzen von echarts und dessen Abhängigkeiten', () => {
    const text = abschnitt()
    const paket = (name: string) => JSON.parse(lesen(`node_modules/${name}/package.json`))
    const namen = ['echarts', ...Object.keys(paket('echarts').dependencies)]
    expect(namen).toContain('zrender')
    for (const name of namen) {
      expect(text).toContain(name)
      expect(text).toContain(paket(name).license)
    }
  })
})
