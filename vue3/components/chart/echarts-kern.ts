// Der gemeinsame ECharts-Teil von kit-chart. Nur über import() laden (zeichner.ts), sonst landet ECharts im Einstieg der App.
import { init, registerLocale, use } from 'echarts/core'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'
// @ts-ignore Sprachdatei ohne Typen
import deutsch from 'echarts/i18n/langDE-obj.js'

use([GridComponent, LegendComponent, TooltipComponent, SVGRenderer])
registerLocale('DE', deutsch)

export { init, use }
