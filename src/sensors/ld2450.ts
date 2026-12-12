import type { Field, Sensor, Settings, Target } from '../core/types'
import { check, firmware, indices, le16, u16, validate } from './shared'

const prefixes = ['zone1', 'zone2', 'zone3']
const coords = ['x1', 'y1', 'x2', 'y2']
const zoneKeys = ['zoneMode', ...prefixes.flatMap((p) => coords.map((c) => p + c))]
const fields: Field[] = [
  {
    group: 'Tracking',
    key: 'mode',
    label: 'Tracking mode',
    min: 1,
    max: 2,
    options: { 1: 'Single target', 2: 'Multiple targets' },
  },
  {
    group: 'Zones',
    key: 'zoneMode',
    label: 'Zone filter',
    min: 0,
    max: 2,
    options: { 0: 'Disabled', 1: 'Include', 2: 'Exclude' },
  },
  ...zoneKeys.slice(1).map((key) => ({
    group: 'Zones',
    key,
    label: 'Zone ' + key[4] + ' ' + key.slice(5).toUpperCase(),
    min: -32768,
    max: 32767,
    unit: 'mm',
  })),
]

// The target sign bit means positive. Both 0 and 0x8000 represent zero.
function signedMagnitude(n: number) {
  return n & 0x8000 ? n & 0x7fff : n === 0 ? 0 : -n
}
function encodeMagnitude(n: number) {
  return le16(n < 0 ? -n : n | 0x8000)
}

// In contrast, the zone command uses normal little-endian int16 values.
function unpackZones(p: number[]) {
  check(p.length === 26 && u16(p) <= 2, 'Invalid LD2450 zones')
  const zones: Settings = {}
  zoneKeys.forEach((key, i) => {
    zones[key] = (u16(p, 2 * i) << 16) >> 16
  })
  return zones
}

function validateZones(draft: Settings) {
  for (const p of prefixes) {
    if (coords.every((c) => draft[p + c] === 0)) continue
    check(
      draft[p + 'x1'] !== draft[p + 'x2'] && draft[p + 'y1'] !== draft[p + 'y2'],
      'Each zone must have an area or use all zeros',
    )
  }
}

function matchesFilter(zones: Settings, x: number, y: number) {
  const inside = prefixes.some((p) => {
    const [x1, y1, x2, y2] = coords.map((c) => zones[p + c])
    return (
      x >= Math.min(x1, x2) &&
      x <= Math.max(x1, x2) &&
      y >= Math.min(y1, y2) &&
      y <= Math.max(y1, y2)
    )
  })
  return zones.zoneMode === 0 || (zones.zoneMode === 1 ? inside : !inside)
}

export const ld2450: Sensor = {
  id: 'ld2450',
  name: 'LD2450',
  description: 'Multi-target tracking and zones',
  baud: 256000,
  frames: ['tracking'],
  zones: true,
  fields,
  firmware: firmware(0),
  validate: validateZones,
  decode(b) {
    if (b.length !== 30 || b[0] !== 0xaa) return null
    const targets: Target[] = []
    for (let i = 4; i < 28; i += 8) {
      const x = signedMagnitude(u16(b, i))
      const y = signedMagnitude(u16(b, i + 2))
      if (!x && !y) continue
      targets.push({ x, y, speed: signedMagnitude(u16(b, i + 4)) * 10, resolution: u16(b, i + 6) })
    }
    return { targets }
  },
  async read(cmd) {
    const p = await cmd(0x91)
    check(p.length === 2 && [1, 2].includes(u16(p)), 'Invalid LD2450 tracking mode')
    return { mode: u16(p), ...unpackZones(await cmd(0xc1)) }
  },
  async write(cmd, draft, previous) {
    validate(fields, draft, previous)
    validateZones(draft)
    if (draft.mode !== previous.mode) await cmd(draft.mode === 1 ? 0x80 : 0x90)
    if (zoneKeys.some((key) => draft[key] !== previous[key])) {
      await cmd(
        0xc2,
        zoneKeys.flatMap((key) => le16(draft[key])),
      )
    }
  },
  simulate() {
    let mode = 2
    let data = [0, 1000, 1000, -1000, 5000, ...Array(8).fill(0)].flatMap(le16)
    return {
      reply(id, payload) {
        switch (id) {
          case 0xa0:
            return [0, 0, 2, 1, 0x16, 0x24, 0x06, 0x22]
          case 0x80:
            mode = 1
            return []
          case 0x90:
            mode = 2
            return []
          case 0x91:
            return le16(mode)
          case 0xc1:
            return [...data]
          case 0xc2:
            data = [...payload]
            return []
          default:
            return null
        }
      },
      report(tick) {
        const zones = unpackZones(data)
        const targets = indices(3).flatMap((i) => {
          const phase = tick / 30 + 2 * i
          const x = Math.round(1600 * Math.sin(phase))
          const y = Math.round(1800 + 1250 * i + 700 * Math.cos(phase))
          if ((mode === 1 && i > 0) || !matchesFilter(zones, x, y)) return Array(8).fill(0)
          const speed = Math.round(-23 * Math.sin(phase))
          return [
            ...encodeMagnitude(x),
            ...encodeMagnitude(y),
            ...encodeMagnitude(speed),
            ...le16(320),
          ]
        })
        return [0xaa, 0xff, 3, 0, ...targets, 0x55, 0xcc]
      },
    }
  },
}
