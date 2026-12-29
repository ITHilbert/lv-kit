// Deutsche Formate von kit-chart in Achse, Tooltip und Tabelle (#5652).
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { gezeichnet, montiereChart, raeumeAuf, stelleUmgebung, svgTexte, tabelle, tooltip } from './chart-helfer'

beforeEach(() => stelleUmgebung())
afterEach(() => raeumeAuf())

const mitWerten = (werte: (number | null)[], props = {}) =>
  montiereChart({ beschriftungen: werte.map((_, i) => `P${i}`), reihen: [{ name: 'R', werte }], ...props })
const werteDerTabelle = () => tabelle().slice(1).map((zeile) => zeile[1])
const beschriftungenDerTabelle = () => tabelle().slice(1).map((zeile) => zeile[0])

describe('Werte', () => {
  // chart AK4
  test.each([
    ['zahl', 1234.5, '1.234,5', /^-?[\d.]+(,\d{1,2})?$/],
    ['prozent', 12.5, '12,5 %', /^-?[\d.]+(,\d{1,2})? %$/],
    ['euro', 1234.5, '1.234,50 €', /^-?[\d.]+,\d{2} €$/],
  ])('AK4 %s: %d erscheint in Tooltip und Tabelle als „%s“, die Achse hat dieselbe Form', async (format, wert, text, form) => {
    await mitWerten([wert, 0], { format })
    await gezeichnet('P0')
    const achse = svgTexte().filter((t) => /^-?\d/.test(t))
    expect(achse.length).toBeGreaterThan(1)
    for (const marke of achse) expect(marke).toMatch(form)
    expect(werteDerTabelle()[0]).toBe(text)
    await tooltip(0, text)
  })

  // chart AK4 (Grenzfälle: kein Wert, 0, negativ, Rundung auf höchstens 2 Stellen)
  test.each([
    ['zahl', ['–', '0', '-1.234,5', '1,23']],
    ['prozent', ['–', '0 %', '-1.234,5 %', '1,23 %']],
    ['euro', ['–', '0,00 €', '-1.234,50 €', '1,23 €']],
  ])('AK4 %s: null, 0, negative und lange Werte', async (format, erwartet) => {
    await mitWerten([null, 0, -1234.5, 1.23456], { format })
    expect(werteDerTabelle()).toEqual(erwartet)
  })

  // chart AK4 (Laravel liefert Decimal-Felder als Text)
  test('AK4 Zahlen als Text gelten als Zahl, anderer Text als kein Wert', async () => {
    const werte = ['1234.50', '-3', '0.00', '', ' ', '1.234,50', '0x10', '1e3', 'abc', 7] as unknown as number[]
    await mitWerten(werte, { format: 'euro' })
    await gezeichnet('P0')
    expect(werteDerTabelle()).toEqual(['1.234,50 €', '-3,00 €', '0,00 €', '–', '–', '–', '–', '–', '–', '7,00 €'])
    await tooltip(0, '1.234,50 €')
  })

  // chart AK4
  test.each([['euro', 0, '1.235 €'], ['euro', 1, '1.234,6 €'], ['zahl', 3, '1.234,560'], ['prozent', 1, '1.234,6 %']])(
    'AK4 %s mit %d Nachkommastellen: %s', async (format, nachkommastellen, erwartet) => {
      await mitWerten([1234.56], { format, nachkommastellen })
      expect(werteDerTabelle()).toEqual([erwartet])
    })
})

describe('Beschriftungen', () => {
  const mitBeschriftungen = (beschriftungen: (string | number)[], beschriftungFormat?: string) =>
    montiereChart({ beschriftungen, beschriftungFormat, reihen: [{ name: 'R', werte: beschriftungen.map((_, i) => i + 1) }] })

  // chart AK4
  test.each([
    ['datum', ['2026-12-29', '2024-02-29'], ['29.12.2026', '29.02.2024']],
    ['monat', ['2026-12-29', '2026-05'], ['Dez. 2026', 'Mai 2026']],
    [undefined, ['2026-12-29', 2026], ['2026-12-29', '2026']],
  ])('AK4 %s steht in Achse, Tooltip und Tabelle gleich', async (format, roh, erwartet) => {
    await mitBeschriftungen(roh, format)
    await gezeichnet(...erwartet)
    expect(beschriftungenDerTabelle()).toEqual(erwartet)
    await tooltip(0, erwartet[0])
  })

  // chart AK4
  test.each(['datum', 'monat'])('AK4 %s: was kein Datum ist, bleibt stehen', async (format) => {
    const roh = ['Quartal 1', '2026-13-01', '2026-02-30', '']
    await mitBeschriftungen(roh, format)
    expect(beschriftungenDerTabelle()).toEqual(roh)
  })

  // chart AK4
  test.each(['America/New_York', 'Pacific/Kiritimati'])('AK4 der Kalendertag bleibt in der Zeitzone %s derselbe', async (zone) => {
    const vorher = process.env.TZ
    process.env.TZ = zone
    try {
      // Gegenprobe: Die Zeitzone greift, Mitternacht ist dort nicht 0 Uhr UTC.
      expect(new Date('2026-12-01T00:00:00Z').getHours()).not.toBe(0)
      const w = await mitBeschriftungen(['2026-12-01', '2026-12-31'], 'datum')
      expect(beschriftungenDerTabelle()).toEqual(['01.12.2026', '31.12.2026'])
      await w.setProps({ beschriftungFormat: 'monat' })
      expect(beschriftungenDerTabelle()).toEqual(['Dez. 2026', 'Dez. 2026'])
    } finally {
      if (vorher === undefined) delete process.env.TZ
      else process.env.TZ = vorher
    }
  })
})
