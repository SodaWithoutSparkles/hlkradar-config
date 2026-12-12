import { expect, it, vi } from 'vitest'
import { sensors } from '../sensors'
import { Session, Simulator } from './session'

it.each(sensors)(
  '$name simulates telemetry, firmware and verified settings changes over bytes',
  async (sensor) => {
    vi.useFakeTimers()
    const sample = vi.fn()
    const log = vi.fn()
    const session = new Session(sensor, new Simulator(sensor), {
      sample,
      log,
      disconnected: vi.fn(),
    })
    try {
      await session.connect()
      expect(sample).toHaveBeenCalledOnce()
      const snapshot = await session.configure(async (cmd) => {
        expect(await sensor.firmware(cmd)).toBeTruthy()
        return sensor.read(cmd)
      })
      const draft = { ...snapshot }
      if (sensor.zones) {
        draft.mode = 1
        draft.zone1x1 = -123
        draft.zoneMode = 2
      } else {
        draft.timeout = 60
      }
      if (sensor.engineering) {
        if (sensor.id === 'ld2410c') draft.motion2 = 53
        else draft.trigger2 = 53
        await session.configure((cmd) => sensor.engineering!(cmd, true))
        await vi.advanceTimersByTimeAsync(100)
        const energy = sample.mock.lastCall?.[0].energy
        expect(sensor.id === 'ld2410c' ? energy.Motion : energy.Energy).toHaveLength(
          sensor.id === 'ld2410c' ? 9 : 16,
        )
      }
      expect(draft).not.toEqual(snapshot)
      await session.configure((cmd) => sensor.write(cmd, draft, snapshot))
      expect(await session.configure(sensor.read)).toEqual(draft)
      expect(log.mock.calls.filter(([kind]) => kind === 'WARN' || kind === 'ERROR')).toEqual([])
    } finally {
      await session.disconnect()
      vi.useRealTimers()
    }
  },
)
