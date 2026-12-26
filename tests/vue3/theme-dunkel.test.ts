// Zusatzdatei für den dunklen Modus (theme-dunkel, #5223). Die Farben im Browser sind im Echtlauf gemessen.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, test } from 'vitest'

const themen = resolve(__dirname, '../../vue3/themes')
const NAVY = '#073259'
const laden = (name: string) => import(/* @vite-ignore */ name)

async function uebersetzen(quelle: string): Promise<string> {
  const { compile } = await laden('@tailwindcss/node')
  return (await compile(quelle, { base: themen, onDependency: () => {} })).build([])
}

const beide = '@import "tailwindcss";\n@import "./tailwind.css";\n@import "./tailwind-dunkel.css";\n'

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

function farbe(name: string): string {
  const css = readFileSync(resolve(themen, 'tailwind-dunkel.css'), 'utf8') + readFileSync(resolve(themen, '../../css/ith-tokens.css'), 'utf8')
  const wert = css.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6}|var\\((--[a-z-]+)\\))`))
  if (!wert) throw new Error(`Variable ${name} fehlt`)
  return wert[2] ? farbe(wert[2]) : wert[1]
}

describe('Theme Tailwind, dunkler Modus', () => {
  test.each(['text', 'nebentext', 'fehler'])('AK1 --kit-dunkel-%s ist auf Navy lesbar', (name) => {
    expect(kontrast(farbe(`--kit-dunkel-${name}`), NAVY)).toBeGreaterThanOrEqual(4.5)
  })

  test.each(['knopf', 'knopf-hover', 'knopf-aktiv', 'gefahr', 'gefahr-hover'])('AK2 --kit-dunkel-%s trägt die Schrift und hebt sich von Navy ab', (name) => {
    expect(kontrast(farbe(`--kit-dunkel-${name}`), farbe('--kit-dunkel-knopf-text'))).toBeGreaterThanOrEqual(4.5)
    expect(kontrast(farbe(`--kit-dunkel-${name}`), NAVY)).toBeGreaterThanOrEqual(3)
  })

  test('AK1 AK2 AK3 Regeln stehen nur im dunklen Modus und nehmen helle Flächen aus', async () => {
    const css = await uebersetzen(beide)
    const stelle = css.indexOf('--kit-dunkel-text)')
    expect(stelle).toBeGreaterThan(-1)
    expect(css).toMatch(/@media \(prefers-color-scheme: dark\)/)
    for (const flaeche of ['.kit-card *', '.kit-dialog__content *', '[data-kit-hell] *']) {
      expect(css).toContain(flaeche)
    }
  })

  test('AK4 tailwind.css allein kennt keinen dunklen Modus', async () => {
    const css = await uebersetzen('@import "tailwindcss";\n@import "./tailwind.css";\n')
    expect(css).not.toContain('prefers-color-scheme')
    expect(css).not.toContain('kit-dunkel')
  })

  test('AK5 ein eigenes @custom-variant dark der App gilt', async () => {
    const css = await uebersetzen(`${beide}@custom-variant dark (&:where(.dark, .dark *));\n`)
    expect(css).toContain('--kit-dunkel-text)')
    expect(css).toContain(':where(.dark, .dark *)')
    expect(css).not.toContain('prefers-color-scheme')
  })

  // Regeln der dunklen Datei, die die Ringfarbe setzen und die Klasse im Selektor nennen.
  function ringRegeln(klasse: string): { selektor: string; variable: string }[] {
    const quelle = readFileSync(resolve(themen, 'tailwind-dunkel.css'), 'utf8')
    return [...quelle.matchAll(/([^{}]+)\{[^{}]*--tw-ring-color: var\((--[a-z-]+)\)/g)]
      .map(([, selektor, variable]) => ({ selektor, variable }))
      .filter(({ selektor }) => selektor.includes(klasse))
  }

  // tailwind.css setzt die Ringfarbe mit :focus-visible; ohne diese Pseudoklasse verliert die dunkle Regel (#5309).
  test('AK6 die Ringfarbe gilt mit :focus-visible und hebt sich von Navy ab', () => {
    const regeln = ringRegeln('.kit-button')
    expect(regeln).toHaveLength(1)
    const [{ selektor, variable }] = regeln
    expect(selektor).toContain(':focus-visible')
    for (const klasse of ['.kit-button', '.kit-dialog__trigger', '.kit-tabs__tab', '.kit-card *', '[data-kit-hell] *']) {
      expect(selektor).toContain(klasse)
    }
    expect(kontrast(farbe(variable), NAVY)).toBeGreaterThanOrEqual(3)
  })

  // Felder zeigen den Ring in tailwind.css mit :focus, die Knöpfe am Feld mit :focus-visible (#5411).
  test('AK7 der Fokusring der Eingabefelder hebt sich von Navy ab, helle Flächen sind ausgenommen', () => {
    const regeln = ringRegeln('[class*="__input"]')
    expect(regeln).toHaveLength(1)
    const [{ selektor, variable }] = regeln
    expect(selektor).toContain('[class^="kit-"][class*="__input"]:focus,')
    expect(selektor).toContain(':is(.kit-combobox__trigger, .kit-input-token__toggle, .kit-input-token__copy):focus-visible')
    for (const flaeche of ['.kit-card *', '.kit-dialog__content *', '.kit-accordion__item *', '.bg-white:not([class*="dark:bg-"]) *', '[data-kit-hell] *']) {
      expect(selektor).toContain(flaeche)
    }
    expect(kontrast(farbe(variable), NAVY)).toBeGreaterThanOrEqual(3)
  })
})
