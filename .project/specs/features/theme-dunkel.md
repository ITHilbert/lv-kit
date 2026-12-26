# Theme Tailwind – dunkler Modus

## Zweck
Auf dunklem Seitengrund (Navy `#073259`) sind Feldbeschriftungen und Hauptknöpfe des Themes `tailwind.css` nicht zu erkennen (1,18:1 und 1,00:1). Eine zusätzliche Datei macht sie lesbar (#5223, Fund aus NodeDraw #4838/#4840).

## Regeln
- `vue3/themes/tailwind-dunkel.css` ist freiwillig und wird nach `tailwind.css` eingebunden. `tailwind.css` selbst bleibt ohne Regeln für den dunklen Modus: Apps ohne dunklen Seitengrund hätten sonst weiße Schrift auf Weiß.
- „Dunkler Modus“ ist die Tailwind-Variante `dark` der App, also `prefers-color-scheme` oder ein eigenes `@custom-variant dark`.
- In Flächen, die hell bleiben, gelten weiter die Farben von `tailwind.css`: `.kit-card`, `.kit-dialog__content`, `.kit-accordion__item`, `.bg-white` ohne `dark:bg-…` und alles unter `data-kit-hell`.
- Hauptknöpfe (alle `.kit-button` außer `secondary`, `back`, `edit`, `cancel`, `show`, `delete`) und `.kit-dialog__trigger`: Fläche Cyan, dunkle Schrift; Hover und gedrückt heller. `delete`: helles Rot, dunkle Schrift.

## Akzeptanzkriterien
- **AK1** Gegeben beide Dateien eingebunden und dunkler Modus auf Navy, dann haben Feldbeschriftungen (`.kit-label`, `.kit-…__label`), Fehlermeldungen (`.kit-…__error`), Breadcrumb, Reiter und der Umschalter am Passwortfeld mindestens 4,5:1.
- **AK2** Gegeben wie AK1, dann hat der Text auf Hauptknöpfen, `delete` und `.kit-dialog__trigger` mindestens 4,5:1 zur Knopffläche (auch bei Hover und gedrückt) und die Knopffläche mindestens 3:1 zum Seitengrund.
- **AK3** Gegeben dunkler Modus, wenn ein Element in einer hell bleibenden Fläche steht (siehe Regeln), dann hat es dieselben Farben wie im hellen Modus.
- **AK4** Gegeben nur `tailwind.css` oder der helle Modus, dann ändert sich nichts.
- **AK5** Gegeben ein eigenes `@custom-variant dark` der App, dann richten sich die Regeln danach.
- **AK6** Gegeben dunkler Modus auf Navy, wenn ein `.kit-button`, `.kit-dialog__trigger` oder `.kit-tabs__tab` mit der Tab-Taste erreicht wird, dann hat sein Fokusring mindestens 3:1 zum Seitengrund. In hell bleibenden Flächen und im hellen Modus bleibt der Ring unverändert (#5309).
- **AK7** Gegeben dunkler Modus auf Navy, wenn ein Eingabefeld (`.kit-…__input`) den Fokus hat oder ein Knopf am Feld (`.kit-combobox__trigger`, `.kit-input-token__toggle`, `.kit-input-token__copy`) mit der Tab-Taste erreicht wird, dann hat der Fokusring mindestens 3:1 zum Seitengrund. In hell bleibenden Flächen und im hellen Modus bleibt der Ring unverändert (#5411).
