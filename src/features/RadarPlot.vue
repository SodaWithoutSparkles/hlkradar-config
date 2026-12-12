<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import type { Settings, Target } from '../core/types'

const props = defineProps<{
  settings: Settings
  targets?: Target[]
  editing?: number
}>()
const emit = defineEmits<{ draw: [coordinates: Settings] }>()
const grid = useId()
const palette = ['var(--accent)', '#b17325', '#7364bd']
const svg = ref<SVGSVGElement>()
type Point = { x: number; y: number }
const drag = ref<{ id: number; zone: number; from: Point; to: Point }>()
const zones = computed(() =>
  [1, 2, 3]
    .map((number) => {
      const prefix = 'zone' + number
      const current = drag.value?.zone === number ? drag.value : undefined
      const { x, y } = current?.from ?? {
        x: props.settings[prefix + 'x1'],
        y: props.settings[prefix + 'y1'],
      }
      const end = current?.to ?? { x: props.settings[prefix + 'x2'], y: props.settings[prefix + 'y2'] }
      return {
        number,
        x: -Math.max(x, end.x),
        y: -Math.max(y, end.y),
        width: Math.abs(end.x - x),
        height: Math.abs(end.y - y),
      }
    })
    .filter((z) => z.width && z.height),
)
const overflow = computed(
  () =>
    zones.value.some((z) => z.x < -5500 || z.x + z.width > 5500 || z.y < -8000 || z.y + z.height > 0) ||
    props.targets?.some((t) => Math.abs(t.x) > 5500 || t.y < 0 || t.y > 8000),
)

function point(event: PointerEvent): Point {
  const matrix = svg.value!.getScreenCTM()!
  const pixel = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
  const snap = (value: number) => Math.round(-value / 50) * 50
  return {
    x: Math.max(-5500, Math.min(5500, snap(pixel.x))),
    y: Math.max(0, Math.min(8000, snap(pixel.y))),
  }
}
function begin(event: PointerEvent) {
  if (!props.editing || event.button !== 0 || drag.value) return
  svg.value!.setPointerCapture(event.pointerId)
  const from = point(event)
  drag.value = { id: event.pointerId, zone: props.editing, from, to: from }
}
function move(event: PointerEvent) {
  if (drag.value?.id === event.pointerId) drag.value.to = point(event)
}
function end(event: PointerEvent) {
  if (drag.value?.id !== event.pointerId) return
  const { zone, from } = drag.value
  drag.value = undefined
  const to = point(event)
  if (props.editing !== zone || from.x === to.x || from.y === to.y) return
  const key = 'zone' + zone
  emit('draw', {
    [key + 'x1']: Math.min(from.x, to.x),
    [key + 'x2']: Math.max(from.x, to.x),
    [key + 'y1']: Math.min(from.y, to.y),
    [key + 'y2']: Math.max(from.y, to.y),
  })
}
</script>

<template>
  <svg
    ref="svg"
    viewBox="-5800 -8350 11600 9150"
    role="img"
    aria-label="Radar field in metres. The sensor is at the bottom. Positive X points left."
    :class="{ editable: editing }"
    @pointerdown="begin"
    @pointermove="move"
    @pointerup="end"
    @lostpointercapture="drag = undefined"
  >
    <defs>
      <pattern :id="grid" width="1000" height="1000" patternUnits="userSpaceOnUse">
        <path d="M0 1000V0H1000" fill="none" stroke="var(--line)" stroke-width="24" />
      </pattern>
    </defs>
    <rect x="-5000" y="-8000" width="10000" height="8000" :fill="'url(#' + grid + ')'" />
    <path d="M-5000 0H5000M0 0V-8000" stroke="var(--muted)" stroke-width="15" stroke-dasharray="75 65" />
    <g v-for="n in 4" :key="n">
      <circle :r="n * 2000" fill="none" stroke="var(--accent)" stroke-opacity=".22" stroke-width="20" />
      <text x="-5410" :y="100 - n * 2000">{{ n * 2 }}m</text>
    </g>
    <g v-for="n in [-4, -2, 2, 4]" :key="'x' + n">
      <text :x="-n * 1000" y="510">{{ n > 0 ? '+' : '' }}{{ n }}m</text>
    </g>
    <circle r="165" fill="var(--ink)" />
    <text y="535">Sensor</text>
    <g
      v-for="z in zones"
      :key="z.number"
      :fill="palette[z.number - 1]"
      :opacity="settings.zoneMode || editing ? 1 : 0.4"
    >
      <rect
        :x="z.x"
        :y="z.y"
        :width="z.width"
        :height="z.height"
        fill-opacity=".12"
        :stroke="palette[z.number - 1]"
        :stroke-width="z.number === editing ? 55 : 30"
      />
      <text :x="z.x + z.width / 2" :y="z.y + z.height / 2 + 105" class="zone">Z{{ z.number }}</text>
    </g>
    <g
      v-for="(target, i) in targets"
      :key="i"
      :transform="'translate(' + -target.x + ' ' + -target.y + ')'"
    >
      <circle r="370" :fill="palette[i]" opacity=".19" />
      <circle r="225" :fill="palette[i]" />
      <text y="97" class="target">{{ i + 1 }}</text>
    </g>
  </svg>
  <p v-if="overflow">Some coordinates fall outside the plot. Check the numeric values below.</p>
</template>

<style scoped>
svg {
  display: block;
  width: 100%;
  max-height: 450px;
  background: var(--bg);
  border-radius: 12px;
  user-select: none;
}
svg.editable {
  cursor: crosshair;
  touch-action: none;
}
text {
  font: 500 295px system-ui;
  fill: var(--muted);
  text-anchor: middle;
}
text.target {
  fill: white;
  font-weight: 700;
}
text.zone {
  fill: inherit;
  font-weight: 700;
}
</style>
