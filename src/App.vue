<script setup lang="ts">
import { computed, defineAsyncComponent, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Activity,
  SlidersHorizontal,
  Terminal,
  Unplug,
  Sun,
  Moon,
  RefreshCw,
} from 'lucide-vue-next'
import Connect from './Connect.vue'
import { useDevice } from './store'
import { download } from './download'
const Monitor = defineAsyncComponent(() => import('./features/Monitor.vue'))
const Settings = defineAsyncComponent(() => import('./features/Settings.vue'))
const Diagnostics = defineAsyncComponent(() => import('./Diagnostics.vue'))
const d = useDevice(),
  route = useRoute(),
  router = useRouter()
const tabs = [
  ['monitor', 'Monitor', Activity],
  ['settings', 'Configuration', SlidersHorizontal],
  ['diagnostics', 'Diagnostics', Terminal],
] as const
const view = computed(() => d.sensor.views?.find((v) => v.id === route.params.tab))
const tab = computed(() => tabs.find(([id]) => id === route.params.tab)?.[0] ?? 'monitor')
const dark = ref(localStorage.theme === 'dark')
watch(
  dark,
  (v) => {
    document.documentElement.classList.toggle('dark', v)
    localStorage.theme = v ? 'dark' : 'light'
  },
  { immediate: true },
)
watch(
  () => d.session,
  (s) => {
    if (s) router.replace('/monitor')
  },
)
const confirmLoss = () => !d.changes.length || confirm('Discard pending changes?')
function guard(e: BeforeUnloadEvent) {
  if (d.changes.length) {
    e.preventDefault()
    e.returnValue = true
  }
}
window.addEventListener('beforeunload', guard)
onUnmounted(() => window.removeEventListener('beforeunload', guard))
async function load(e: Event) {
  const input = e.target as HTMLInputElement,
    file = input.files?.[0],
    session = d.session
  input.value = ''
  if (!file) return
  try {
    const data = JSON.parse(await file.text())
    if (session === d.session && confirmLoss()) {
      d.error = ''
      d.stage(data)
    }
  } catch (e) {
    d.error = String(e)
  }
}
</script>
<template>
  <header class="top">
    <div>
      <img :src="'./radar.svg'" alt="" width="34" /><strong>HLK Radar</strong><span>Configurator</span>
      <button class="theme ml-auto" aria-label="Toggle theme" @click="dark = !dark">
        <Sun v-if="dark" :size="18" /><Moon v-else :size="18" />
      </button>
    </div>
  </header>
  <main>
    <div v-if="d.error" role="alert" class="warning">{{ d.error }}</div>
    <div v-if="d.notice" role="status" class="success">{{ d.notice }}</div>
    <Connect v-if="!d.session || d.busy === 'Connecting'" />
    <template v-else>
      <div class="flex items-center gap-3 flex-wrap mast">
        <div class="mr-auto">
          <p class="eyebrow">{{ d.link || 'Connecting…' }}</p>
          <h1>{{ d.sensor.name }}</h1>
          <p>{{ d.firmware ? 'Firmware ' + d.firmware + ' · ' : '' }}{{ d.received }} reports</p>
        </div>
        <button class="btn" :disabled="!!d.busy" @click="confirmLoss() && d.refresh()">
          <RefreshCw :size="15" /> Read settings
        </button>
        <button class="btn" :disabled="!!d.busy" @click="confirmLoss() && d.disconnect()">
          <Unplug :size="16" />Disconnect
        </button>
      </div>
      <nav class="tabs">
        <RouterLink
          v-for="[id, label, icon] in tabs"
          :key="id"
          :to="'/' + id"
          :class="{ selected: !view && id === tab }"
          ><component :is="icon" :size="17" />{{ label }}</RouterLink
        ><RouterLink
          v-for="v in d.sensor.views"
          :key="v.id"
          :to="'/' + v.id"
          :class="{ selected: view === v }"
          >{{ v.label }}</RouterLink
        >
      </nav>
      <p v-if="d.busy" role="status">{{ d.busy }}…</p>
      <component
        v-if="view"
        :is="view.component"
        :sensor="d.sensor"
        :sample="d.sample"
        :settings="d.snapshot"
      />
      <template v-else-if="tab === 'monitor'">
        <button
          class="btn mb-4"
          v-if="d.sensor.engineering"
          :disabled="!d.ready || !d.received || !!d.busy"
          @click="d.toggle()"
        >
          {{ d.engineering ? 'Disable' : 'Enable' }} engineering mode
        </button>
        <Monitor v-if="d.received" :sensor="d.sensor" :sample="d.sample" :settings="d.snapshot" />
        <p v-else-if="!d.busy">
          Waiting for a valid report. Check the model, baud rate and connection.
        </p>
      </template>
      <template v-else-if="tab === 'settings'">
        <template v-if="d.ready">
          <div class="flex gap-2 mb-4">
            <label class="btn"
              >Import draft<input
                hidden
                type="file"
                accept=".json"
                :disabled="!!d.busy"
                @change="load"
            /></label>
            <button
              class="btn"
              @click="
                download(d.sensor.id + '.json', {
                  model: d.sensor.id,
                  version: 1,
                  settings: d.draft,
                })
              "
            >
              Export draft
            </button>
          </div>
          <Settings :sensor="d.sensor" v-model="d.draft" :disabled="!!d.busy" />
          <p v-if="d.uncertain" class="warning">
            Export your draft if needed, then read settings again before applying.
          </p>
          <div class="actions panel sticky bottom-2 p-4">
            <span>{{ d.changes.length }} pending changes</span
            ><button
              class="btn ml-auto"
              :disabled="!d.changes.length || !!d.busy"
              @click="d.revert"
            >
              Revert</button
            ><button
              class="btn primary"
              :disabled="d.uncertain || !d.received || !d.changes.length || !!d.busy"
              @click="d.apply"
            >
              Apply
            </button>
          </div>
        </template>
        <p v-else>Read the device successfully before editing settings.</p>
      </template>
      <Diagnostics v-else />
    </template>
  </main>
</template>
