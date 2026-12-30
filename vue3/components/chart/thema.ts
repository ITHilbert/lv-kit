// Aussehen von kit-chart als ECharts-Thema; Farben zur Laufzeit aus den CSS-Variablen --kit-chart-* an `.kit-chart`.
// Als Thema statt als Optionen gilt es auch für Achsen und Reihen eigener Arten.
export type KitChartFarben = {
  reihen: string[]
  text?: string
  achse?: string
  raster?: string
  flaeche?: string
  schrift?: string
}

/** Fehlt eine Variable, bleibt der Eintrag weg und ECharts nimmt seinen Standard. */
export function leseFarben(flaeche: HTMLElement): KitChartFarben {
  const stil = getComputedStyle(flaeche.closest('.kit-chart') ?? flaeche)
  const lese = (name: string) => stil.getPropertyValue(`--kit-chart-${name}`).trim() || undefined
  return {
    reihen: [1, 2, 3, 4, 5, 6].flatMap((nr) => lese(String(nr)) ?? []),
    text: lese('text'),
    achse: lese('achse'),
    raster: lese('raster'),
    flaeche: lese('flaeche'),
    schrift: stil.fontFamily || undefined,
  }
}

const ZEILE_ZEICHEN = 14
// Erst der ganze Teil samt geschützter Leerzeichen; passt er nicht in eine Zeile, das einzelne Wort.
const TEILE = /[^\s-](?:[^\s-]|[\u00a0\u202f]){0,13}(?![^\s-]|[\u00a0\u202f])-?|[^\s-]{1,14}-?|-/g

/** Bricht lange Beschriftungen an Leerzeichen und Bindestrichen um, Wörter nur, wenn sie allein zu lang sind; ECharts trennt überall. */
export function umbrich(text: string): string {
  const zeilen = ['']
  for (const wort of text.match(TEILE) ?? []) {
    const letzte = zeilen[zeilen.length - 1]
    const verbunden = letzte + (letzte === '' || letzte.endsWith('-') ? '' : ' ') + wort
    if (letzte === '' || verbunden.length <= ZEILE_ZEICHEN) zeilen[zeilen.length - 1] = verbunden
    else zeilen.push(wort)
  }
  return text.length > ZEILE_ZEICHEN ? zeilen.join('\n') : text
}

const farbe = (color: string | undefined) => (color ? { color } : {})

export function baueThema(f: KitChartFarben): Record<string, unknown> {
  const schrift = { ...farbe(f.text), ...(f.schrift ? { fontFamily: f.schrift } : {}) }
  const rand = f.flaeche ? { borderColor: f.flaeche } : {}
  const achse = {
    axisLine: { lineStyle: farbe(f.achse) },
    axisTick: { show: false },
    axisLabel: { ...farbe(f.text), hideOverlap: true },
    splitLine: { lineStyle: farbe(f.raster) },
  }
  return {
    ...(f.reihen.length ? { color: f.reihen } : {}),
    backgroundColor: 'transparent',
    textStyle: schrift,
    // Die letzte Beschriftung bleibt auch bei wenig Platz: Der jüngste Zeitraum trägt oft einen Zusatz.
    categoryAxis: { ...achse, axisLabel: { ...achse.axisLabel, formatter: umbrich, lineHeight: 16, showMaxLabel: true } },
    valueAxis: achse,
    timeAxis: achse,
    logAxis: achse,
    legend: {
      textStyle: schrift,
      pageTextStyle: schrift,
      ...(f.text ? { pageIconColor: f.text } : {}),
      ...(f.raster ? { pageIconInactiveColor: f.raster, inactiveColor: f.raster } : {}),
    },
    tooltip: {
      textStyle: schrift,
      ...(f.flaeche ? { backgroundColor: f.flaeche } : {}),
      ...(f.achse ? { borderColor: f.achse } : {}),
      borderWidth: 1,
      axisPointer: { lineStyle: farbe(f.achse), shadowStyle: { ...farbe(f.raster), opacity: 0.25 } },
    },
    line: { symbolSize: 8, lineStyle: { width: 2 } },
    // Trennlinie je Balken 1 px, zwischen zwei Balken also 2 px.
    bar: { barGap: 0, barMaxWidth: 48, itemStyle: { borderRadius: [4, 4, 0, 0], borderWidth: 1, ...rand } },
    pie: {
      radius: '42%', // Bei 360 px Seitenbreite bleibt daneben Platz für Wörter wie „Empfehlung“.
      itemStyle: { borderWidth: 2, ...rand },
      label: { ...schrift, formatter: (teil: { name: string }) => umbrich(teil.name), lineHeight: 16, overflow: 'break', bleedMargin: 0, distanceToLabelLine: 4 },
      labelLine: { length: 4, length2: 4 },
    },
  }
}
