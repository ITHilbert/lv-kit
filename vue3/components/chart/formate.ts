// Deutsche Formate von kit-chart: Werte (Zahl, Prozent, Euro) und Beschriftungen (Datum, Monat).
export type KitChartFormat = 'zahl' | 'prozent' | 'euro'
export type KitChartBeschriftungFormat = 'text' | 'datum' | 'monat'

export const KEIN_WERT = '–'

export const istZahl = (wert: unknown): wert is number => typeof wert === 'number' && Number.isFinite(wert)

/** Wert einer Reihe als Zahl. Text wie „1234.50“ zählt mit, weil Laravel Decimal-Felder als Text liefert; sonst kein Wert. */
export function leseWert(roh: unknown): number | null {
  const wert = typeof roh === 'string' && /^-?\d+(\.\d+)?$/.test(roh) ? Number(roh) : roh
  return istZahl(wert) ? wert : null
}

/** Formatierer für Achse, Tooltip und Tabelle. `prozent`: 12,5 ergibt „12,5 %“, nicht 1.250 %. */
export function wertFormatierer(format: KitChartFormat, nachkommastellen?: number): (wert: unknown) => string {
  const fest = istZahl(nachkommastellen) ? Math.min(20, Math.max(0, Math.trunc(nachkommastellen))) : undefined
  const zahl = new Intl.NumberFormat('de-DE', {
    ...(format === 'euro' ? { style: 'currency', currency: 'EUR' } : {}),
    minimumFractionDigits: fest ?? (format === 'euro' ? 2 : 0),
    maximumFractionDigits: fest ?? 2,
  })
  const zusatz = format === 'prozent' ? '\u00a0%' : ''
  return (wert) => (istZahl(wert) ? zahl.format(wert) + zusatz : KEIN_WERT)
}

// Kalendertage ohne Zeitzone: in UTC gelesen und in UTC ausgegeben.
const TAG = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })
const MONAT = new Intl.DateTimeFormat('de-DE', { month: 'short', year: 'numeric', timeZone: 'UTC' })

/** `JJJJ-MM-TT` oder `JJJJ-MM` als Datum; alles andere, auch der 30. Februar, ist keins. */
function leseTag(text: string): { datum: Date; mitTag: boolean } | null {
  const m = text.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/)
  if (!m) return null
  const datum = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3] ?? 1)))
  return datum.toISOString().startsWith(text) ? { datum, mitTag: m[3] !== undefined } : null
}

export function formatiereBeschriftung(roh: string | number, format: KitChartBeschriftungFormat): string {
  const text = String(roh)
  const tag = format === 'text' ? null : leseTag(text)
  if (!tag) return text
  if (format === 'monat') return MONAT.format(tag.datum)
  return tag.mitTag ? TAG.format(tag.datum) : text
}
