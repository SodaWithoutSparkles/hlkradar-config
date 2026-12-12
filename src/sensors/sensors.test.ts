import { expect, it, vi } from 'vitest'
import type { Command } from '../core/types'
import { ld2410c } from './ld2410c'
import { ld2410s } from './ld2410s'
import { ld2450 } from './ld2450'
import { sensors } from './index'

const bytes = (hex: string) => Uint8Array.from(hex.split(' '), (b) => parseInt(b, 16))

it('converts LD2410S raw amplitudes to display dB without losing the original values', () => {
  const report = new Uint8Array(80)
  report[6] = 1
  const raw = [0, 3900, 2343, 2308, 1843, 632, 1702, 1476, 600, 1529, 2280, 1886, 500, 1523, 2059, 2024]
  const view = new DataView(report.buffer)
  raw.forEach((n, i) => view.setUint32(12 + 4 * i, n, true))
  const sample = ld2410s.decode(report)
  expect(sample?.rawEnergy).toEqual(raw)
  expect(sample?.energy?.Energy).toEqual([
    0, 31.8, 27.2, 27.2, 25.1, 15.6, 24.6, 22.9, 15.6, 23.5, 26.8, 25.1, 14, 23.5, 26, 26,
  ])
  view.setUint32(12, 100000, true)
  expect(ld2410s.decode(report)?.energy?.Energy[0]).toBe(60)
})

// Golden frames from each manual, independent of simulator encoders.
it('decodes LD2410C engineering offsets with and without the two retained bytes', () => {
  const report = bytes(
    'F4 F3 F2 F1 23 00 01 AA 03 1E 00 3C 00 00 39 00 00 08 08 3C 22 05 03 03 04 03 06 05 00 00 39 10 13 06 06 08 04 03 05 55 00 F8 F7 F6 F5',
  )
  const sample = ld2410c.decode(report)
  expect(sample?.energy).toEqual({
    Motion: [60, 34, 5, 3, 3, 4, 3, 6, 5],
    Stationary: [0, 0, 57, 16, 19, 6, 6, 8, 4],
  })
  expect(sample?.light).toBe(3)
  const older = Uint8Array.of(...report.slice(0, 37), ...report.slice(39))
  older[4] = 33
  expect(ld2410c.decode(older)?.energy).toEqual(sample?.energy)
  expect(ld2410c.decode(older)?.light).toBeUndefined()
  expect(ld2410s.decode(report)).toBeNull()
})

it('decodes LD2450 sign-magnitude and ignores both representations of empty slots', () => {
  const sample = ld2450.decode(
    bytes(
      'AA FF 03 00 0E 03 B1 86 10 00 40 01 00 00 00 00 00 00 00 00 00 80 00 80 00 00 00 00 55 CC',
    ),
  )
  expect(sample?.targets).toEqual([{ x: -782, y: 1713, speed: -160, resolution: 320 }])
})

it('distinguishes 2410S presence and stale distance and rejects invalid states', () => {
  expect(ld2410s.decode(bytes('6E 01 00 01 62'))?.distanceCm).toBeUndefined()
  expect(ld2410s.decode(bytes('6E 02 00 01 62'))?.distanceCm).toBe(256)
  expect(ld2410s.decode(bytes('6E 04 00 01 62'))).toBeNull()
  expect(ld2410s.decode(bytes('F4 F3 F2 F1 03 00 03 32 00 F8 F7 F6 F5'))?.progress).toBe(50)
})

it('formats BCD firmware and rejects a model mismatch', async () => {
  const response = async () => [1, 0, 0x44, 2, 0x16, 0x15, 0x09, 0x22]
  expect(await ld2410c.firmware(response)).toBe('2.44.22091516')
  await expect(ld2450.firmware(response)).rejects.toThrow('type')
})

it('accepts both LD2410S firmware layouts and rejects arbitrary lengths', async () => {
  const words = [1, 0, 0x34, 0x12, 2, 0]
  expect(await ld2410s.firmware(async () => words)).toBe('1.4660.2')
  expect(await ld2410s.firmware(async () => [1, 2, 3, 4, ...words])).toBe('1.4660.2')
  await expect(ld2410s.firmware(async () => [0, 0, ...words])).rejects.toThrow()
})

it('validates all settings before sending even the first write', async () => {
  const cmd = vi.fn<Command>()
  const tracking = ld2450.simulate()
  const zones = await ld2450.read(async (id) => tracking.reply(id, [])!)
  await expect(
    ld2450.write(cmd, { ...zones, mode: 1, zone1x2: zones.zone1x1 }, zones),
  ).rejects.toThrow('area')
  const presence = ld2410s.simulate()
  const common = await ld2410s.read(async (id) => presence.reply(id, [])!)
  await expect(ld2410s.write(cmd, { ...common, near: 15, far: 10 }, common)).rejects.toThrow(
    'Nearest gate',
  )
  await expect(ld2410s.write(cmd, { ...common, statusHz: 2.4 }, common)).rejects.toThrow(
    'frequency',
  )
  expect(cmd).not.toHaveBeenCalled()
})

it.each(sensors)(
  'round-trips settings through $name and skips unchanged commands',
  async (sensor) => {
    const demo = sensor.simulate()
    const cmd = vi.fn<Command>(async (id, payload = []) => {
      const reply = demo.reply(id, payload)
      if (reply === null) throw new Error('Unsupported command')
      return reply
    })
    expect(sensor.decode(Uint8Array.from(demo.report(1)))).toBeTruthy()
    const snapshot = await sensor.read(cmd)
    expect(Object.keys(snapshot).sort()).toEqual(sensor.fields.map((f) => f.key).sort())
    cmd.mockClear()
    await sensor.write(cmd, snapshot, snapshot)
    expect(cmd).not.toHaveBeenCalled()
    const draft = { ...snapshot }
    if (sensor === ld2410c) {
      draft.motion3 = draft.stationary3 = 40
      draft.timeout = 3600
    } else if (sensor === ld2410s) {
      draft.statusHz = 1.5
      draft.distanceHz = 8
      draft.trigger2 = 42
      draft.hold2 = 28
    } else {
      draft.mode = 1
      draft.zoneMode = 2
      draft.zone1x1 = -1500
    }
    await sensor.write(cmd, draft, snapshot)
    if (sensor === ld2410c)
      expect(cmd).toHaveBeenCalledWith(0x64, [
        ...bytes('00 00 03 00 00 00 01 00 28 00 00 00 02 00 28 00 00 00'),
      ])
    if (sensor === ld2410s)
      expect(cmd).toHaveBeenCalledWith(0x70, [
        ...bytes(
          '05 00 0C 00 00 00 0A 00 00 00 00 00 06 00 28 00 00 00 02 00 0F 00 00 00 0C 00 50 00 00 00 0B 00 05 00 00 00',
        ),
      ])
    if (sensor === ld2450) expect(cmd.mock.calls[1][1]?.slice(0, 4)).toEqual([2, 0, 0x24, 0xfa])
    expect(await sensor.read(cmd)).toEqual(draft)
    cmd.mockClear()
    const key = sensor.fields.find((f) => f.readonly)?.key ?? ('mode' in draft ? 'mode' : 'far')
    await expect(sensor.write(cmd, { ...draft, [key]: 0xff }, draft)).rejects.toThrow()
    expect(cmd).not.toHaveBeenCalled()
  },
)
