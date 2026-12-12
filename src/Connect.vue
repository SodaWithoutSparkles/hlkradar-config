<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ArrowRight, Check, Usb, Bluetooth, Play, ShieldCheck } from 'lucide-vue-next'
import { useDevice } from './store'
import { sensors } from './sensors'
import { BLE_PRESETS, BLEConnection, SerialConnection } from './core/transport/lib'
const d = useDevice()
const baud = ref(d.sensor.baud)
watch(
  () => d.sensor,
  (s) => (baud.value = s.baud),
)
const modes = [
  { id: 'serial', label: 'USB serial', icon: Usb },
  { id: 'ble-uart', label: 'BLE UART', icon: Bluetooth },
  { id: 'demo', label: 'Simulator', icon: Play },
] as const
const mode = ref<(typeof modes)[number]['id']>('serial')
watch([mode, () => d.sensor], () => { d.error = '' })
const ble = ref({
  preset: 'nordic_uart',
  serviceUUID: '',
  txCharacteristicUUID: '',
  rxCharacteristicUUID: '',
})
const supported = computed(() =>
  mode.value === 'serial'
    ? SerialConnection.isSupported()
    : mode.value === 'ble-uart'
      ? BLEConnection.isSupported()
      : true,
)
function connect() {
  const kind = mode.value
  d.connect(
    kind === 'serial'
      ? { kind, baudRate: baud.value }
      : kind === 'ble-uart'
        ? { kind, ...ble.value }
        : { kind },
  )
}
</script>
<template>
  <div class="intro">
    <p class="eyebrow">DEVICE SETUP</p>
    <h1>Connect your radar</h1>
    <p>Choose a sensor and how you want to connect.</p>
  </div>
  <div class="models grid grid-cols-1 sm:grid-cols-3 gap-4" :inert="!!d.busy">
    <button
      v-for="s in sensors"
      :key="s.id"
      class="model"
      :aria-pressed="s === d.sensor"
      @click="d.sensor = s"
    >
      <Check v-if="s === d.sensor" class="tick" :size="19" />
      <svg viewBox="0 0 200 102" aria-hidden="true">
        <defs>
          <pattern :id="s.id" width="10" height="10" patternUnits="userSpaceOnUse">
            <circle cx="5" cy="5" r=".85" fill="currentColor" opacity=".2" />
          </pattern>
        </defs>
        <rect width="200" height="102" :fill="'url(#' + s.id + ')'" />
        <g fill="none" stroke="currentColor" stroke-width="1.1">
          <path
            v-for="r in [19, 37, 55, 73]"
            :key="r"
            :d="
              'M' +
              (100 - r * 0.866) +
              ' ' +
              (89 - r / 2) +
              ' a' +
              r +
              ' ' +
              r +
              ' 0 0 1 ' +
              r * 1.732 +
              ' 0'
            "
            opacity=".48"
          />
          <path d="M37 52L100 89 163 52" stroke-dasharray="3 3" />
          <path d="M100 89L78 20Q95 13 113 17Z" fill="currentColor" opacity=".13" stroke="none" />
          <path d="M100 89L78 20" />
          <g
            v-for="(point, i) in s.zones
              ? [
                  [68, 54],
                  [108, 29],
                  [134, 52],
                ]
              : s.engineering
                ? [
                    [80, 38],
                    [117, 60],
                  ]
                : [[94, 48]]"
            :key="i"
          >
            <circle :cx="point[0]" :cy="point[1]" r="8" fill="currentColor" opacity=".15" />
            <circle :cx="point[0]" :cy="point[1]" r="3.5" fill="currentColor" />
          </g>
          <circle cx="100" cy="89" r="3" fill="currentColor" />
        </g>
      </svg>
      <strong>{{ s.name }}</strong><span>{{ s.description }}</span>
    </button>
  </div>
  <form class="panel setup" :inert="!!d.busy" @submit.prevent="connect">
    <h2>Connection method</h2>
    <div class="modes flex">
      <button
        v-for="m in modes"
        type="button"
        :key="m.id"
        :aria-pressed="mode === m.id"
        @click="mode = m.id"
      >
        <component :is="m.icon" :size="17" />{{ m.label }}
      </button>
    </div>
    <div v-if="!supported" class="warning">
      This connection requires a compatible browser on HTTPS or localhost. Try desktop Chrome or
      Edge, or choose Simulator.
    </div>
    <template v-else-if="mode === 'serial'"
      ><label
        >Baud rate<input type="number" min="1" required v-model.number="baud" list="rates"
      /></label>
      <datalist id="rates">
        <option v-for="r in [9600, 19200, 38400, 57600, 115200, 230400, 256000, 460800]" :key="r">
          {{ r }}
        </option>
      </datalist>
      <p>Select the port for your USB-to-UART adapter in the browser prompt.</p></template
    >
    <template v-else-if="mode === 'ble-uart'"
      ><label
        >Bridge profile<select v-model="ble.preset">
          <option v-for="(p, k) in BLE_PRESETS" :key="k" :value="k">{{ p.name }}</option>
          <option value="custom">Custom UUIDs</option>
        </select></label
      >
      <template v-if="ble.preset === 'custom'"
        ><label>Service UUID<input v-model="ble.serviceUUID" required /></label
        ><label>Write UUID<input v-model="ble.txCharacteristicUUID" required /></label
        ><label>Notify UUID<input v-model="ble.rxCharacteristicUUID" required /></label
      ></template>
      <p v-if="ble.preset.startsWith('ffe')">
        Preset order is service / write / notify. The app checks FFE1 and FFE2 for supported directions.
      </p>
      <p>
        Set the bridge UART to match your radar (factory default {{ d.sensor.baud }} baud). Select
        the dongle, not the radar's built-in Bluetooth.
      </p></template
    >
    <p v-else>
      Explore {{ d.sensor.name }} with simulated reports and editable settings. Changes reset on
      disconnect.
    </p>
    <div class="actions">
      <small><ShieldCheck :size="16" /> All data stays in your browser</small
      ><button class="btn primary" :disabled="!supported || !!d.busy">
        {{ d.busy || (mode === 'demo' ? 'Start simulator' : 'Connect') }} <ArrowRight :size="17" />
      </button>
    </div>
  </form>
</template>
