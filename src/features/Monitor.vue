<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Sensor, Settings, Sample } from '../core/types'
import RadarPlot from './RadarPlot.vue'

const props = defineProps<{ sensor: Sensor; sample: Sample; settings: Settings }>()
const readings = ref<(number | undefined)[]>([])
watch(
  () => props.sensor,
  () => {
    readings.value = []
  },
)
watch(
  () => props.sample,
  (sample) => {
    if (sample.presence === undefined) return
    readings.value.push(sample.distanceCm)
    if (readings.value.length > 100) readings.value.shift()
  },
  { immediate: true },
)
const scale = computed(() =>
  Math.max(1, Math.ceil(Math.max(...readings.value.map((d) => d ?? 0)) / 100)),
)
const path = computed(() =>
  readings.value
    .map((d, i, a) =>
      d === undefined
        ? ''
        : (a[i - 1] === undefined ? 'M' : 'L') + (100 - a.length + i) + ',' + (100 - d / scale.value),
    )
    .join(' '),
)
const channels = computed(() =>
  Object.entries(props.sample.energy ?? {}).map(([name, values]) => ({
    name,
    values,
    thresholds: (name === 'Energy' ? ['Trigger', 'Hold'] : [name]).map((key) => ({
      label: key === name ? 'Threshold' : key,
      levels: values.map((_, index) => props.settings[key.toLowerCase() + index]),
    })),
  })),
)
const maximum = computed(() =>
  Math.max(100, ...channels.value.flatMap(({ values, thresholds }) => [
    ...values,
    ...thresholds.flatMap(({ levels }) => levels.filter(Number.isFinite)),
  ])),
)
function gateLabel(index: number) {
  return [`Gate ${index}`, ...channels.value.flatMap(({ name, values, thresholds }) => [
    `${name} ${values[index]}`,
    ...thresholds.map(({ label, levels }) => `${label} ${levels[index] ?? 'unavailable'}`),
  ])].join(', ')
}
const visibleGate = ref(0)
const metres = (mm: number) => (mm / 1000).toFixed(2)
</script>

<template>
  <div class="monitor">
    <section v-if="sensor.frames.includes('tracking')">
      <header>
        <h3>Target tracking</h3>
        <span>{{ sample.targets?.length ?? 0 }} detected</span>
      </header>
      <RadarPlot :settings="settings" :targets="sample.targets" />
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>Target</th>
              <th>X (m)</th>
              <th>Y (m)</th>
              <th>Range (m)</th>
              <th>Speed (m/s)</th>
              <th>Resolution (mm)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(t, i) in sample.targets" :key="i">
              <th>{{ i + 1 }}</th>
              <td>{{ metres(t.x) }}</td>
              <td>{{ metres(t.y) }}</td>
              <td>{{ metres(Math.hypot(t.x, t.y)) }}</td>
              <td>{{ metres(t.speed) }}</td>
              <td>{{ t.resolution }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="!sample.targets?.length">
        {{ sample.targets ? 'No targets in range' : 'Waiting for tracking data…' }}
      </p>
    </section>
    <template v-else>
      <div class="metrics">
        <section>
          <span>Presence</span><strong>{{ sample.presence ?? '—' }}</strong>
        </section>
        <section>
          <span>Distance</span
          ><strong>{{ sample.distanceCm == null ? '—' : metres(sample.distanceCm * 10) + ' m' }}</strong>
        </section>
        <section v-if="sample.light != null">
          <span>Ambient light</span><strong>{{ sample.light }}</strong>
        </section>
      </div>
      <section v-if="sample.progress != null">
        <header>
          <h3>Calibration</h3>
          <span>{{ sample.progress }}%</span>
        </header>
        <progress :value="sample.progress" max="100" />
      </section>
      <section>
        <header>
          <h3>Distance history</h3>
          <span>Last 100 readings</span>
        </header>
        <div class="trend">
          <span>{{ scale }} m</span><span>0 m</span>
          <svg
            viewBox="-1 -3 102 106"
            preserveAspectRatio="none"
            role="img"
            aria-label="Measured distance over recent reports"
          >
            <path
              d="M0 0H100M0 25H100M0 50H100M0 75H100M0 100H100"
              stroke="var(--line)"
              vector-effect="non-scaling-stroke"
            />
            <path
              :d="path"
              stroke="var(--accent)"
              fill="none"
              stroke-width="2.5"
              stroke-linejoin="round"
              stroke-linecap="round"
              vector-effect="non-scaling-stroke"
            />
          </svg>
          <p v-if="!path">{{ sample.presence ? 'No recent distance data' : 'Waiting for reports…' }}</p>
        </div>
      </section>
      <section v-if="channels.length">
        <header>
          <h3>Gate energy{{ sample.rawEnergy ? ' (dB)' : '' }}</h3>
          <span>Peak scale {{ maximum }}</span>
        </header>
        <div class="legend">
          <b>Gate {{ visibleGate }}</b>
          <div v-for="({ name, values, thresholds }, i) in channels" :key="name">
            <span><i :class="{ alt: i }" />{{ name }} {{ values[visibleGate] ?? '—' }}</span>
            <span v-for="({ label, levels }, j) in thresholds" :key="label">
              <em :class="{ dashed: j }" />{{ label }} {{ levels[visibleGate] ?? '—' }}
            </span>
          </div>
          <span v-if="sample.rawEnergy">Raw {{ sample.rawEnergy[visibleGate] }}</span>
        </div>
        <div class="bars">
          <button
            v-for="(_, index) in channels[0].values"
            :key="index"
            type="button"
            :aria-label="gateLabel(index)"
            :aria-pressed="visibleGate === index"
            @mouseenter="visibleGate = index"
            @focus="visibleGate = index"
            @click="visibleGate = index"
          >
            <div v-for="({ name, values, thresholds }, i) in channels" :key="name" class="bar">
              <i :class="{ alt: i }" :style="{ height: (100 * values[index]) / maximum + '%' }" />
              <template v-for="({ label, levels }, j) in thresholds" :key="label">
                <em
                  v-if="levels[index] != null"
                  :class="{ dashed: j }"
                  :style="{ bottom: (100 * levels[index]) / maximum + '%' }"
                />
              </template>
            </div>
            <span>{{ index }}</span>
          </button>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.monitor {
  display: grid;
  gap: 16px;
  font-variant-numeric: tabular-nums;
  min-width: 0;
}
section {
  border: 1px solid var(--line);
  background: var(--surface);
  border-radius: 16px;
  padding: clamp(14px, 3vw, 24px);
  min-width: 0;
}
.metrics {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(min(130px, 100%), 1fr));
}
.metrics strong {
  display: block;
  font-size: clamp(21px, 3vw, 31px);
  letter-spacing: -0.035em;
  margin-top: 8px;
}
.metrics section:first-child {
  background: var(--soft);
  color: var(--accent);
}
h3 {
  margin: 0;
  font-size: 16px;
}
header,
.legend {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
header {
  justify-content: space-between;
}
span,
p,
.legend {
  color: var(--muted);
  font-size: 13px;
}
p {
  text-align: center;
}
progress {
  accent-color: var(--accent);
  width: 100%;
}
.trend {
  position: relative;
  height: 140px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.trend svg {
  position: absolute;
  inset: 0 0 0 40px;
  height: 100%;
  width: calc(100% - 40px);
}
.trend p {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: var(--surface);
  padding: 5px;
  margin: 0;
}
.bars {
  display: flex;
  gap: 2px;
  padding-bottom: 24px;
}
.bars button {
  flex: 1;
  min-width: 0;
  margin: 0;
  padding: 0 1%;
  height: 150px;
  border: 0;
  border-radius: 4px;
  position: relative;
  background: var(--bg);
  display: flex;
  justify-content: center;
  gap: 6%;
  align-items: end;
  cursor: pointer;
}
.bars button[aria-pressed='true'] {
  background: var(--soft);
}
.bars span {
  position: absolute;
  bottom: -22px;
  font-size: 11px;
}
i {
  display: inline-block;
  border-radius: 3px;
  background: var(--accent);
  width: 10px;
  height: 10px;
  margin-right: 6px;
}
.legend div {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.bar {
  position: relative;
  display: flex;
  align-items: end;
  height: 100%;
  width: 45%;
  max-width: 28px;
}
.bar:only-of-type {
  width: 90%;
}
.bar i {
  width: 100%;
  margin: 0;
}
em {
  display: inline-block;
  width: 18px;
  border-top: 2px solid currentColor;
  vertical-align: middle;
  margin-right: 5px;
}
em.dashed {
  border-top-style: dashed;
}
.bar em {
  position: absolute;
  width: 100%;
  left: 0;
  transform: translateY(50%);
  box-shadow: 0 0 0 1px var(--surface);
}
i.alt {
  background: #b98436;
}
.scroll {
  overflow: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  text-align: right;
  margin-top: 12px;
}
th,
td {
  padding: 10px 8px;
  white-space: nowrap;
}
th {
  font-weight: 500;
  color: var(--muted);
  text-align: inherit;
}
tr {
  border-bottom: 1px solid var(--line);
}
</style>
