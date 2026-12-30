// Diagramm kit-chart (#5664): letzte Beschriftung der Kategorienachse, Umbruch an geschützten Leerzeichen.
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { umbrich } from '../../vue3/components/chart/thema'
import { gezeichnet, instanz, montiereChart, raeumeAuf, stelleUmgebung, svgTexte } from './chart-helfer'

const MONATE = ['Dez. 2025', 'Jan. 2026', 'Feb. 2026', 'März 2026', 'Apr. 2026', 'Mai 2026', 'Juni 2026', 'Juli 2026', 'Aug. 2026', 'Sep. 2026', 'Okt. 2026', 'Nov. 2026']
const LETZTE = 'Dez. 2026 (bis\u00a029.12.)'
const dreizehnMonate = {
  beschriftungen: [...MONATE, LETZTE],
  reihen: [{ name: 'Besucher', werte: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17] }],
}

/** Sichtbare Achsenbeschriftungen mit ihrer waagerechten Lage, von links nach rechts. */
function achsenTexte() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const liste = (instanz() as any).getZr().storage.getDisplayList(true) as any[]
  return liste
    .filter((el) => el.parent?.type === 'text' && /20\d\d/.test(el.parent.style.text) && !el.parent.ignore)
    .map((el) => {
      const kasten = el.parent.getBoundingRect().clone()
      kasten.applyTransform(el.parent.getComputedTransform())
      return { text: el.parent.style.text as string, links: kasten.x as number, rechts: (kasten.x + kasten.width) as number }
    })
    .filter((t, i, alle) => alle.findIndex((a) => a.text === t.text) === i)
    .sort((a, b) => a.links - b.links)
}

beforeEach(() => stelleUmgebung())
afterEach(() => raeumeAuf())

describe('Letzte Beschriftung', () => {
  // chart AK14
  test.each([
    ['balken', 264], ['balken', 330], ['balken', 390], ['balken', 460], ['balken', 600], ['balken', 900],
    ['linie', 264], ['linie', 390], ['linie', 600],
  ])('AK14 %s bei %i px: die letzte bleibt und überdeckt keine andere', async (art, breite) => {
    stelleUmgebung({ breite })
    await montiereChart({ art, ...dreizehnMonate })
    await gezeichnet('(bis 29.12.)')
    const texte = achsenTexte()
    expect(texte.length).toBeGreaterThan(1)
    expect(texte.length).toBeLessThan(13)
    expect(texte.at(-1)!.text).toContain('29.12.')
    for (let i = 1; i < texte.length; i++) expect(texte[i].links, texte[i].text).toBeGreaterThanOrEqual(texte[i - 1].rechts)
  })

  // chart AK14
  test('AK14 optionen schalten sie ab', async () => {
    stelleUmgebung({ breite: 390 })
    await montiereChart({ art: 'balken', ...dreizehnMonate, optionen: { xAxis: { axisLabel: { showMaxLabel: false } } } })
    await gezeichnet('Dez. 2025')
    expect(svgTexte()).not.toContain('(bis 29.12.)')
  })
})

describe('Umbruch', () => {
  // chart AK15
  test.each([
    ['U+00A0', 'Dez. 2026 (bis\u00a029.12.)', 'Dez. 2026\n(bis\u00a029.12.)'],
    ['U+202F', 'Dez. 2026 (bis\u202f29.12.)', 'Dez. 2026\n(bis\u202f29.12.)'],
    ['normales Leerzeichen', 'Dez. 2026 (bis 29.12.)', 'Dez. 2026 (bis\n29.12.)'],
    ['zu langer Teil', 'Umsatz\u00a0Norddeutschland gesamt', 'Umsatz\nNorddeutschlan\nd gesamt'],
    ['zu langer Teil mit drei Wörtern', 'Region\u00a0Süd\u00a0Bayern\u00a0Ost', 'Region\nSüd\u00a0Bayern\u00a0Ost'],
    ['Bindestrich', 'Online-Marketing Beratung', 'Online-\nMarketing\nBeratung'],
  ])('AK15 %s', (_name, text, erwartet) => {
    expect(umbrich(text)).toBe(erwartet)
  })

  // chart AK15
  test('AK15 der Kreis hält den Teil zusammen', async () => {
    await montiereChart({ art: 'kreis', beschriftungen: [LETZTE, 'Rest'], reihen: [{ name: 'Anteil', werte: [40, 60] }] })
    await gezeichnet('Dez. 2026', '(bis 29.12.)')
  })
})
