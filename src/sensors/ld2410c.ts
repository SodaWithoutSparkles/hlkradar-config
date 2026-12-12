import type { Field, Sensor, Settings } from '../core/types'
import {
  check,
  firmware,
  gateFields,
  indices,
  le16,
  parameters,
  standard,
  u16,
  u32,
  validate,
} from './shared'

const states = [
  'Clear',
  'Moving',
  'Stationary',
  'Moving + stationary',
  'Calibrating',
  'Calibrated',
  'Calibration failed',
]
const gates = indices(9)
const common: Field[] = [
  { group: 'Detection', key: 'motionMax', label: 'Last motion gate', min: 2, max: 8 },
  { group: 'Detection', key: 'stationaryMax', label: 'Last stationary gate', min: 2, max: 8 },
  { group: 'Detection', key: 'timeout', label: 'Unoccupied delay', min: 0, max: 65535, unit: 's' },
]
const fields = [
  ...common,
  ...gateFields(9, ['Motion', 'Stationary'], (channel, i) => channel === 'Stationary' && i < 2),
]

export const ld2410c: Sensor = {
  id: 'ld2410c',
  name: 'LD2410C',
  description: 'Motion and stationary presence',
  baud: 256000,
  frames: ['standard'],
  fields,
  async engineering(cmd, enabled) { await cmd(enabled ? 0x62 : 0x63) },
  firmware: firmware(1),
  decode(b) {
    const engineering = b[6] === 1 && (b.length === 43 || b.length === 45)
    const basic = b[6] === 2 && b.length === 23
    const state = b[8]
    if ((!engineering && !basic) || b[7] !== 0xaa || b[b.length - 6] !== 0x55 || state > 6)
      return null
    return {
      presence: states[state],
      distanceCm: state > 0 && state < 4 ? u16(b, 15) : undefined,
      light: b.length === 45 ? b[37] : undefined,
      energy: engineering
        ? { Motion: [...b.slice(19, 28)], Stationary: [...b.slice(28, 37)] }
        : undefined,
    }
  },
  async read(cmd) {
    const p = await cmd(0x61)
    check(p.length === 24 && p[0] === 0xaa && p[1] === 8, 'Invalid LD2410C settings')
    const result: Settings = { motionMax: p[2], stationaryMax: p[3], timeout: u16(p, 22) }
    for (const i of gates) {
      result['motion' + i] = p[4 + i]
      result['stationary' + i] = p[13 + i]
    }
    return result
  },
  async write(cmd, draft, previous) {
    validate(fields, draft, previous)
    if (common.some((f) => draft[f.key] !== previous[f.key])) {
      await cmd(
        0x60,
        parameters(
          [0, 1, 2],
          common.map((f) => draft[f.key]),
        ),
      )
    }
    for (const i of gates) {
      const move = 'motion' + i,
        still = 'stationary' + i
      if (draft[move] !== previous[move] || draft[still] !== previous[still]) {
        // The paired command must preserve the stationary byte even for locked gates.
        await cmd(0x64, parameters([0, 1, 2], [i, draft[move], draft[still]]))
      }
    }
  },
  simulate() {
    let engineering = false
    const p = [
      0xaa,
      8,
      8,
      8,
      ...gates.map((i) => 20 + i * 3),
      ...gates.map((i) => (i < 2 ? 0 : 30)),
      5,
      0,
    ]
    return {
      reply(id, payload) {
        switch (id) {
          case 0xa0:
            return [1, 0, 0x44, 2, 0x16, 0x15, 0x09, 0x22]
          case 0x61:
            return [...p]
          case 0x60:
            p[2] = u32(payload, 2)
            p[3] = u32(payload, 8)
            p.splice(22, 2, ...le16(u32(payload, 14)))
            return []
          case 0x64: {
            const gate = u32(payload, 2)
            p[4 + gate] = u32(payload, 8)
            p[13 + gate] = u32(payload, 14)
            return []
          }
          case 0x62:
          case 0x63:
            engineering = id === 0x62
            return []
          default:
            return null
        }
      },
      report(tick) {
        const distance = Math.round(230 + 120 * Math.sin(tick / 20))
        const moving = gates.map((i) => Math.round(5 + 80 * Math.exp(-((i - distance / 75) ** 2))))
        const still = gates.map((i) => (i < 2 ? 0 : Math.round(moving[i] * 0.7)))
        return standard([
          engineering ? 1 : 2,
          0xaa,
          3,
          ...le16(distance),
          Math.max(...moving),
          ...le16(distance),
          Math.max(...still),
          ...le16(distance),
          ...(engineering ? [8, 8, ...moving, ...still, 107, 1] : []),
          0x55,
          0,
        ])
      },
    }
  },
}
