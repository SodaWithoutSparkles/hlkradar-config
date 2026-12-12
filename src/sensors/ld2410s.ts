import type { Field, Sensor, Settings } from '../core/types'
import {
  check,
  gateFields,
  indices,
  le16,
  le32,
  parameters,
  standard,
  u16,
  u32,
  validate,
} from './shared'

const keys = [5, 10, 6, 2, 12, 11]
const common: Field[] = [
  { group: 'Detection', key: 'far', label: 'Farthest gate', min: 1, max: 16 },
  { group: 'Detection', key: 'near', label: 'Nearest gate', min: 0, max: 16 },
  { group: 'Detection', key: 'timeout', label: 'Unoccupied delay', min: 1, max: 120, unit: 's' },
  {
    group: 'Reporting',
    key: 'statusHz',
    label: 'Status frequency',
    min: 0.5,
    max: 8,
    step: 0.5,
    unit: 'Hz',
  },
  {
    group: 'Reporting',
    key: 'distanceHz',
    label: 'Distance frequency',
    min: 0.5,
    max: 8,
    step: 0.5,
    unit: 'Hz',
  },
  {
    group: 'Reporting',
    key: 'response',
    label: 'Response',
    min: 5,
    max: 10,
    options: { 5: 'Normal', 10: 'Fast' },
  },
]
const fields = [
  ...common,
  ...gateFields(16, ['Trigger', 'Hold'], () => false).map((f) => ({
    ...f,
    min: 10,
    max: 95,
    unit: 'dB',
  })),
]
const gates = indices(16)
function validateRange(s: Settings) {
  check(s.near <= s.far, 'Nearest gate must not exceed farthest gate')
}

export const ld2410s: Sensor = {
  id: 'ld2410s',
  name: 'LD2410S',
  description: 'Low-power presence detection',
  baud: 115200,
  frames: ['minimal', 'standard'],
  fields,
  pacingMs: 300,
  validate: validateRange,
  async engineering(cmd, enabled) {
    await cmd(0x7a, [0, 0, enabled ? 1 : 0, 0, 0, 0])
  },
  async firmware(cmd) {
    const p = await cmd(0)
    // The long ACK includes a four-byte device type. The short ACK omits even status.
    check(p.length === 6 || p.length === 10, 'Unexpected LD2410S firmware response')
    return [6, 4, 2].map((offset) => u16(p, p.length - offset)).join('.')
  },
  decode(b) {
    if (b.length === 13 && b[6] === 3) {
      const progress = u16(b, 7)
      return progress <= 100 ? { progress } : null
    }
    const minimal = b.length === 5 && b[0] === 0x6e
    if (!minimal && (b.length !== 80 || b[6] !== 1)) return null
    const state = b[minimal ? 1 : 7]
    if (state > 3) return null
    const rawEnergy = minimal ? undefined : gates.map((i) => u32(b, 12 + i * 4))
    // Integer hundreds reproduce the vendor display pairs at ask.hlktech.com/question/178914.html.
    return {
      presence: state > 1 ? 'Present' : 'Clear',
      distanceCm: state > 1 ? u16(b, minimal ? 2 : 8) : undefined,
      rawEnergy,
      energy: rawEnergy && {
        Energy: rawEnergy.map((raw) => Math.round(200 * Math.log10(Math.max(1, Math.floor(raw / 100)))) / 10),
      },
    }
  },
  async read(cmd) {
    const p = await cmd(0x71, keys.flatMap(le16))
    check(p.length === 24, 'Invalid LD2410S common parameters')
    const result: Settings = {}
    common.forEach((field, i) => {
      result[field.key] = u32(p, 4 * i) / (field.unit === 'Hz' ? 10 : 1)
    })
    for (const [name, id] of [
      ['trigger', 0x73],
      ['hold', 0x77],
    ] as const) {
      const values = await cmd(id, gates.flatMap(le16))
      check(values.length === 64, 'Invalid LD2410S threshold data')
      gates.forEach((i) => {
        result[name + i] = u32(values, 4 * i)
      })
    }
    return result
  },
  async write(cmd, draft, previous) {
    validate(fields, draft, previous)
    validateRange(draft)
    if (common.some((f) => draft[f.key] !== previous[f.key])) {
      const values = common.map((f) => draft[f.key] * (f.unit === 'Hz' ? 10 : 1))
      await cmd(0x70, parameters(keys, values))
    }
    for (const [prefix, id] of [
      ['trigger', 0x72],
      ['hold', 0x76],
    ] as const) {
      const changed = gates.filter((i) => draft[prefix + i] !== previous[prefix + i])
      if (changed.length > 0) {
        await cmd(
          id,
          parameters(
            changed,
            changed.map((i) => draft[prefix + i]),
          ),
        )
      }
    }
  },
  simulate() {
    let values = [12, 0, 40, 5, 5, 5]
    const triggers = gates.map((i) => 50 - i)
    const holds = gates.map((i) => 35 - i)
    let standardMode = true
    return {
      reply(id, payload) {
        switch (id) {
          case 0:
            return [0, 0, 0, 0, 1, 0, 2, 0, 3, 0]
          case 0x7a:
            standardMode = payload[2] === 1
            return []
          case 0x71:
            return values.flatMap(le32)
          case 0x70:
            values = keys.map((_, i) => u32(payload, i * 6 + 2))
            return []
          case 0x73:
            return gates.flatMap((i) => le32(triggers[i]))
          case 0x72:
            for (let i = 0; i < payload.length; i += 6) triggers[u16(payload, i)] = u32(payload, i + 2)
            return []
          case 0x77:
            return gates.flatMap((i) => le32(holds[i]))
          case 0x76:
            for (let i = 0; i < payload.length; i += 6) holds[u16(payload, i)] = u32(payload, i + 2)
            return []
          default:
            return null
        }
      },
      report(tick) {
        const distance = Math.round(350 + 200 * Math.sin(tick / 20))
        if (!standardMode) return [0x6e, 2, ...le16(distance), 0x62]
        const energy = gates.map((i) => {
          const db = 24 + 42 * Math.exp(-((i - distance / 70) ** 2))
          return Math.round(100 * 10 ** (db / 20))
        })
        return standard([1, 2, ...le16(distance), 0, 0, ...energy.flatMap(le32)])
      },
    }
  },
}
