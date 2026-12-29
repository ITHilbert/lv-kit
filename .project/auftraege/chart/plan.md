# Plan chart (#5652)

Stand: T1 und T2 gebaut, Nachweis im Browser (hell, dunkel, 360 px) in Ordnung, als Nächstes Review, dann Release 1.22.0.
Branch `task/chart` (Paket-Repo laravel-kit), Spec `.project/specs/features/chart.md`, Zielversion 1.22.0.

Gehört in ein Paket für alle? 27 nutzende Apps. a) Allgemeine Komponente, Auftrag Joerg für das Kit, kein App-Bezug. b) Kein bestehendes Verhalten ändert sich: eigener Einstieg `vue3/chart.ts`, `echarts` optional, Themes nur um `kit-chart`-Regeln ergänzt. c) Freiwillig einzubinden. → für alle, Minor.

## Aufgaben
- [x] T1 (AK1–AK13) [senior] Komponente, Einstieg, Themes, README, CHANGELOG — Tests: tests/vue3/chart.test.ts, tests/vue3/chart-formate.test.ts, tests/vue3/chart-laden.test.ts, tests/vue3/chart-themes.test.ts
- [x] T2 Host: Beispiel auf `/ui-kit-vue3`, `echarts` in package.json, Submodul-Stand

Bestehende Tests: tests/vue3/design-tokens.test.ts tests/vue3/theme-dunkel.test.ts tests/vue3/themes-build.test.ts tests/vue3/typecheck.test.ts tests/vue3/inseln.test.ts tests/Feature/Vue3/Vue3QuelltextTest.php tests/Feature/Vue3/Vue3TailwindLayerTest.php
