<script setup lang="ts">
import { computed, ref } from 'vue'
import { useDevice } from './store'
import { download } from './download'
const d = useDevice(),
  filter = ref('All'),
  paused = ref<typeof d.logs>()
const visible = computed(() =>
  (paused.value ?? d.logs).filter((l) => filter.value === 'All' || l.kind === filter.value),
)
</script>
<template>
  <section class="panel setup">
    <div class="flex flex-wrap items-center gap-2">
      <h2 class="mr-auto">Traffic · UTC</h2>
      <select aria-label="Filter traffic" v-model="filter">
        <option v-for="f in ['All', 'RX', 'TX', 'ACK', 'ERROR', 'WARN']" :key="f">{{ f }}</option>
      </select>
      <button class="btn" @click="paused = paused ? undefined : d.logs">
        {{ paused ? 'Resume' : 'Pause' }}
      </button>
      <button class="btn" @click="download('traffic.json', visible)">Export log</button>
    </div>
    <p>Latest 500 events, newest first</p>
    <div class="traffic">
      <div v-for="(l, i) in visible" :key="i">
        <time>{{ l.time }}</time
        ><b>{{ l.kind }}</b
        ><span>{{ l.text }}</span>
      </div>
    </div>
  </section>
</template>
