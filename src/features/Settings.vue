<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import type { Field, Sensor, Settings } from '../core/types'
import RadarPlot from './RadarPlot.vue'

const props = defineProps<{ sensor: Sensor; modelValue: Settings; disabled: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [draft: Settings] }>()
const zone = ref(1)
const id = useId()
const groups = computed(() => {
  const result = new Map<string, Field[]>()
  for (const field of props.sensor.fields) {
    if (!result.has(field.group)) result.set(field.group, [])
    result.get(field.group)!.push(field)
  }
  return [...result]
})
function change(updates: Settings) {
  if (!props.disabled) emit('update:modelValue', { ...props.modelValue, ...updates })
}
function update(field: Field, event: Event) {
  const input = event.target as HTMLInputElement | HTMLSelectElement
  if (!field.readonly)
    change({
      [field.key]: input instanceof HTMLInputElement ? input.valueAsNumber : Number(input.value),
    })
}
function shown(field: Field) {
  return !props.sensor.zones || !/^zone\d/.test(field.key) || field.key.startsWith('zone' + zone.value)
}
function clear() {
  const key = 'zone' + zone.value
  change({ [key + 'x1']: 0, [key + 'y1']: 0, [key + 'x2']: 0, [key + 'y2']: 0 })
}
</script>

<template>
  <div class="settings">
    <section v-for="[name, fields] in groups" :key="name">
      <h3>{{ name }}</h3>
      <p v-if="fields.some((f) => f.reboot)">Restart the sensor to activate changes marked with *.</p>
      <p v-if="fields.some((f) => f.readonly)">Unavailable settings are read-only.</p>
      <template v-if="sensor.zones && name === 'Zones'">
        <div class="zones">
          <button v-for="n in 3" :key="n" type="button" :aria-pressed="n === zone" @click="zone = n">
            Zone {{ n }}
          </button>
          <button type="button" :disabled="disabled" @click="clear">Clear zone {{ zone }}</button>
        </div>
        <RadarPlot :settings="modelValue" :editing="disabled ? undefined : zone" @draw="change" />
        <p>
          Drag to draw zone {{ zone }} or enter the two corners below. Positive X points left. All zeros
          leave a zone unused.
        </p>
      </template>
      <div class="fields" :class="{ gates: name === 'Gate thresholds' }">
        <div v-for="f in fields.filter(shown)" :key="f.key" class="field">
          <label :for="id + f.key"
            >{{ f.label }}{{ f.reboot ? ' *' : '' }}<small v-if="f.unit"> ({{ f.unit }})</small></label
          >
          <select
            v-if="f.options"
            :id="id + f.key"
            :value="modelValue[f.key]"
            :disabled="disabled || f.readonly"
            @change="update(f, $event)"
          >
            <option v-for="(label, value) in f.options" :key="value" :value="value">{{ label }}</option>
          </select>
          <div v-else class="numeric">
            <input
              v-if="name === 'Gate thresholds' && !f.readonly"
              type="range"
              :aria-label="f.label + ' slider'"
              :min="f.min"
              :max="f.max"
              :step="f.step ?? 1"
              :value="Number.isFinite(modelValue[f.key]) ? modelValue[f.key] : f.min"
              :disabled="disabled"
              @input="update(f, $event)"
            />
            <input
              :id="id + f.key"
              type="number"
              required
              :aria-label="f.label"
              :value="Number.isFinite(modelValue[f.key]) ? modelValue[f.key] : ''"
              :min="f.min"
              :max="f.max"
              :step="f.step ?? 1"
              :disabled="disabled || f.readonly"
              @input="update(f, $event)"
            />
          </div>
          <small v-if="!f.options && name !== 'Gate thresholds'">{{ f.min }} – {{ f.max }}</small>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.settings {
  display: grid;
  gap: 16px;
}
section {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: clamp(14px, 3vw, 24px);
  min-width: 0;
}
h3 {
  font-size: 16px;
  margin: 0 0 18px;
}
p {
  font-size: 13px;
  color: var(--muted);
  line-height: 1.5;
}
.fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(190px, 100%), 1fr));
  gap: 18px;
}
.gates {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.field {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 6px;
  font-size: 14px;
  font-weight: 500;
}
small {
  color: var(--muted);
  font-size: 12px;
  font-weight: 400;
}
.numeric {
  display: flex;
  gap: 10px;
  align-items: center;
}
.numeric input,
select {
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
  accent-color: var(--accent);
}
input[type='number'],
select,
button {
  color: var(--ink);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 9px 10px;
  font: inherit;
}
input:invalid {
  border-color: #c34030;
}
input:disabled,
select:disabled {
  background: var(--bg);
  color: var(--muted);
  cursor: not-allowed;
}
.gates input[type='range'] + input[type='number'] {
  max-width: 76px;
}
input[type='range'] {
  margin: 0;
}
.zones {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
button {
  cursor: pointer;
  font-size: 13px;
}
button:last-child {
  margin-left: auto;
}
button[aria-pressed='true'] {
  background: var(--soft);
  color: var(--accent);
  border-color: var(--accent);
}
@media (max-width: 550px) {
  .numeric {
    flex-direction: column;
    align-items: stretch;
  }
  .gates input[type='range'] + input[type='number'] {
    max-width: none;
  }
}
</style>
