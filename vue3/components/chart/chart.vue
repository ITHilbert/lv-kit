<script setup lang="ts">
// Diagramm (Linie, Balken, Kreis, eigene Arten) auf Basis von Apache ECharts, das erst beim Zeichnen geladen wird.
// Props: art, beschriftungen, reihen, titel, beschreibung, format, nachkommastellen, beschriftungFormat, optionen (Objekt oder
// JSON-Text), hoehe (px), laedt, fehler, leerText.
import { computed, ref, watch } from 'vue'
import { diagrammart } from './arten'
import { formatiereBeschriftung, istZahl, wertFormatierer, type KitChartBeschriftungFormat, type KitChartFormat } from './formate'
import type { KitChartReihe, KitDiagrammEingabe } from './modell'
import { leseOptionen } from './optionen'
import { useZeichner, type Zeichnung } from './zeichner'

defineOptions({ name: 'KitChart' })

const props = withDefaults(
  defineProps<{
    art?: string
    beschriftungen?: (string | number)[]
    reihen?: KitChartReihe[]
    titel?: string
    beschreibung?: string
    format?: KitChartFormat
    nachkommastellen?: number
    beschriftungFormat?: KitChartBeschriftungFormat
    optionen?: Record<string, unknown> | string
    hoehe?: number
    laedt?: boolean
    fehler?: string | boolean
    leerText?: string
  }>(),
  {
    art: 'linie',
    beschriftungen: () => [],
    reihen: () => [],
    format: 'zahl',
    beschriftungFormat: 'text',
    hoehe: 320,
    leerText: 'Keine Daten vorhanden.',
  },
)

const STANDARDFEHLER = 'Das Diagramm kann nicht angezeigt werden.'

const flaeche = ref<HTMLElement | null>(null)
const art = computed(() => diagrammart(props.art))

/** Daten für Diagramm und Tabelle: gleich viele Beschriftungen wie Werte, alles Unlesbare ist „kein Wert“. */
const eingabe = computed<KitDiagrammEingabe>(() => {
  const reihen = art.value?.teileEinesGanzen ? props.reihen.slice(0, 1) : props.reihen
  const anzahl = Math.max(props.beschriftungen.length, ...reihen.map((reihe) => reihe.werte.length))
  const stellen = Array.from({ length: anzahl }, (_, i) => i)
  return {
    beschriftungen: stellen.map((i) => formatiereBeschriftung(props.beschriftungen[i] ?? '', props.beschriftungFormat)),
    reihen: reihen.map((reihe) => ({ name: reihe.name, werte: stellen.map((i) => (istZahl(reihe.werte[i]) ? reihe.werte[i] : null)) })),
    formatiere: wertFormatierer(props.format, props.nachkommastellen),
  }
})

const hatDaten = computed(() => {
  const zahlen = eingabe.value.reihen.flatMap((reihe) => reihe.werte).filter(istZahl)
  return zahlen.length > 0 && !(art.value?.teileEinesGanzen && zahlen.reduce((summe, wert) => summe + wert, 0) === 0)
})

const gelesen = computed(() => {
  try {
    return { optionen: leseOptionen(props.optionen) }
  } catch (ursache) {
    return { ursache }
  }
})

/** Falsch benutzt: unbekannte Art oder unlesbare Optionen. */
const falsch = computed(() => {
  if (!art.value) return [`unbekannte Art „${props.art}“`]
  return 'ursache' in gelesen.value ? ['optionen sind nicht lesbar:', gelesen.value.ursache] : null
})
watch(falsch, (grund) => { if (grund) console.error('[kit-chart]', ...grund) }, { immediate: true })

const zeichnung = computed<Zeichnung | null>(() =>
  art.value && !falsch.value ? { art: art.value, eingabe: eingabe.value, optionen: gelesen.value.optionen } : null,
)
const { gescheitert, zeichne } = useZeichner(flaeche, zeichnung)
// Innen geänderte Optionen (gleiches Objekt) bemerkt der Zeichner nicht selbst.
watch(() => props.optionen, (neu, alt) => { if (neu === alt) void zeichne() }, { deep: true, flush: 'post' })

const zustand = computed(() => {
  if (props.fehler || falsch.value || gescheitert.value) return 'fehler'
  if (props.laedt) return 'laedt'
  return hatDaten.value ? 'diagramm' : 'leer'
})
const fehlertext = computed(() => (typeof props.fehler === 'string' && props.fehler) || STANDARDFEHLER)
/** Bei einem Fehler der Darstellung bleiben die Daten erreichbar, nicht bei einem, den die App meldet. */
const mitTabelle = computed(() => hatDaten.value && !props.fehler && !props.laedt)

const name = computed(() => {
  if (props.beschreibung) return props.beschreibung
  const reihen = eingabe.value.reihen.map((reihe) => reihe.name).filter(Boolean).join(', ')
  return [props.titel, [art.value?.name, reihen].filter(Boolean).join(' mit ')].filter(Boolean).join(': ')
})
const platz = computed(() => ({ minHeight: `${props.hoehe}px` }))
</script>

<template>
  <figure class="kit-chart">
    <figcaption v-if="props.titel" class="kit-chart__titel">{{ props.titel }}</figcaption>
    <div v-if="zustand === 'fehler'" class="kit-chart__fehler" role="alert" :style="platz">{{ fehlertext }}</div>
    <div v-else-if="zustand === 'laedt'" class="kit-chart__laden" role="status" :style="platz">Diagramm wird geladen …</div>
    <div v-else-if="zustand === 'leer'" class="kit-chart__leer" :style="platz">{{ props.leerText }}</div>
    <div v-else ref="flaeche" class="kit-chart__flaeche" role="img" :aria-label="name" :style="{ height: `${props.hoehe}px` }"></div>
    <details v-if="mitTabelle" class="kit-chart__daten">
      <summary class="kit-chart__daten-knopf">Daten als Tabelle</summary>
      <div class="kit-chart__tabelle" role="region" aria-label="Daten als Tabelle" tabindex="0">
        <table>
          <thead>
            <tr>
              <th scope="col">Beschriftung</th>
              <th v-for="(reihe, r) in eingabe.reihen" :key="r" scope="col">{{ reihe.name }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(beschriftung, i) in eingabe.beschriftungen" :key="i">
              <th scope="row">{{ beschriftung }}</th>
              <td v-for="(reihe, r) in eingabe.reihen" :key="r">{{ eingabe.formatiere(reihe.werte[i]) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </figure>
</template>
