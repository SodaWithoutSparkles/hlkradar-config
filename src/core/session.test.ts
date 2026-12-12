import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConnectionState, DeviceConnection } from './transport/lib'
import { commandFrame, Framer } from './protocol'
import { Session, Simulator } from './session'
import { ReplayConnection } from './replay'
import type { Sensor } from './types'

const report = Uint8Array.of(0x6e, 2, 30, 0, 0x62)
const ack = commandFrame(0x1ff, Uint8Array.of(0, 0, 1, 0, 64, 0))
const sensor: Sensor = {
  id: 'test',
  name: 'Test',
  description: '',
  baud: 115200,
  frames: ['minimal'],
  fields: [],
  decode: (bytes) => ({ distanceCm: bytes[2] }),
  pacingMs: 0,
  timeoutMs: 30,
  firmware: async () => '1',
  read: async (cmd) => ({ value: (await cmd(1))[0] }),
  write: async (cmd, draft) => {
    await cmd(2, [draft.value])
  },
  simulate: () => {
    let value = 6
    return {
      report: () => [...report],
      reply(id, payload) {
        if (id === 1) return [value]
        if (id !== 2) return null
        value = payload[0]
        return []
      },
    }
  },
}

describe('stream decoder', () => {
  it('handles all split points of concatenated telemetry and ACK frames', () => {
    const bytes = Uint8Array.of(...report, ...ack, ...report)
    for (let i = 0; i <= bytes.length; i++) {
      const f = new Framer(['minimal'])
      expect([...f.push(bytes.slice(0, i)), ...f.push(bytes.slice(i))]).toEqual([
        report,
        ack,
        report,
      ])
      expect(f.dropped).toBe(0)
    }
  })

  it('recovers after a bad trailer, impossible length, and garbage', () => {
    const f = new Framer(['minimal'])
    const bad = Uint8Array.of(9, ...ack.slice(0, -1), 0, ...ack.slice(0, 4), 255, 255)
    expect(f.push(Uint8Array.of(...bad, ...report))).toEqual([report])
    expect(f.dropped).toBe(bad.length)
  })

  it('recognizes the short declared length in the LD2410S 0x71 manual example', () => {
    const frame = commandFrame(0x171, new Uint8Array(26))
    frame[4] = 26
    const f = new Framer(['standard'])
    expect(f.push(frame.slice(0, -2))).toEqual([])
    expect(f.push(frame.slice(-2))).toEqual([frame])
  })
})

class Wire extends DeviceConnection {
  ids: number[] = []
  async connect() {
    this.armDisconnectNotification()
    this.setState(ConnectionState.Connected)
  }
  async disconnect() {
    this.setState(ConnectionState.Disconnected)
  }
  async send(data: Uint8Array) {
    this.ids.push(data[6])
    if (data[6] === 0xff) this.emitData(ack)
    else if (data[6] === 0xfe) this.respond(0xfe)
    else this.handle(data[6])
  }
  handle = (id: number) => this.respond(id)
  respond(id: number, ...payload: number[]) {
    this.emitData(commandFrame(id | 0x100, Uint8Array.of(0, 0, ...payload)))
  }
  inject(data: Uint8Array) {
    this.emitData(data)
  }
  unplug() {
    this.emitUnexpectedDisconnect()
  }
}

async function setup(transport: DeviceConnection) {
  const hooks = { sample: vi.fn(), log: vi.fn(), disconnected: vi.fn() }
  const session = new Session(sensor, transport, hooks)
  await session.connect()
  return { session, ...hooks }
}

afterEach(() => vi.useRealTimers())

describe('device session', () => {
  it('replays fragments at capture time, cancels on disconnect and restarts cleanly', async () => {
    vi.useFakeTimers()
    const replay = new ReplayConnection([
      { atMs: 0, bytes: report.slice(0, 2) },
      { atMs: 20, bytes: report.slice(2) },
      { atMs: 80, bytes: report },
    ])
    const { session, sample } = await setup(replay)
    expect(sample).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(20)
    expect(sample).toHaveBeenCalledWith({ distanceCm: 30 })
    await session.disconnect()
    await vi.advanceTimersByTimeAsync(100)
    expect(sample).toHaveBeenCalledOnce()
    await session.connect()
    await vi.advanceTimersByTimeAsync(80)
    expect(sample).toHaveBeenCalledTimes(3)
    await expect(replay.send(report)).rejects.toThrow('read-only')
    await session.disconnect()
  })

  it('serializes concurrent transactions and commands and accepts interleaved telemetry', async () => {
    const wire = new Wire()
    const { session, sample } = await setup(wire)
    wire.handle = (id) => {
      wire.respond(id + 1, 77)
      wire.inject(commandFrame(0x100 | id))
      wire.inject(report)
      wire.respond(id, id)
    }
    const first = session.configure((cmd) => Promise.all([cmd(1), cmd(2)]))
    const second = session.configure((cmd) => cmd(3))
    expect(await first).toEqual([[1], [2]])
    expect(await second).toEqual([3])
    expect(wire.ids).toEqual([255, 1, 2, 254, 255, 3, 254])
    expect(sample).toHaveBeenCalledTimes(3)
  })

  it('rejects nonzero ACK status and exits configuration', async () => {
    const wire = new Wire()
    const { session } = await setup(wire)
    wire.handle = (id) => wire.inject(commandFrame(id | 0x100, Uint8Array.of(0, 1)))
    await expect(session.configure((cmd) => cmd(5))).rejects.toThrow('status 256')
    expect(wire.ids).toEqual([255, 5, 254])
  })

  it('rejects a timed-out write and blocks subsequent commands even after a late ACK', async () => {
    vi.useFakeTimers()
    const wire = new Wire()
    const { session } = await setup(wire)
    wire.handle = () => {}
    const timeout = expect(session.configure((cmd) => cmd(5))).rejects.toThrow('timed out')
    await vi.advanceTimersByTimeAsync(31)
    await timeout
    wire.respond(5)
    await expect(session.configure((cmd) => cmd(5))).rejects.toThrow('Reconnect')
    expect(wire.ids).toEqual([255, 5, 254])
  })

  it('stops immediately after partial transport failure', async () => {
    const wire = new Wire()
    const { session } = await setup(wire)
    wire.handle = () => {
      throw Object.assign(new Error('Partial BLE write'), { bytesWritten: 20 })
    }
    await expect(session.configure((cmd) => cmd(5))).rejects.toThrow('Partial BLE write')
    await expect(session.configure((cmd) => cmd(5))).rejects.toThrow('Reconnect')
    expect(wire.ids).toEqual([255, 5])
  })

  it('rejects active and queued work on cable loss', async () => {
    const wire = new Wire()
    const { session, disconnected } = await setup(wire)
    wire.handle = () => wire.unplug()
    const results = await Promise.allSettled(
      [1, 2].map((id) => session.configure((cmd) => cmd(id))),
    )
    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected'])
    expect(wire.ids).toEqual([255, 1])
    expect(disconnected).toHaveBeenCalledOnce()
  })

  it('handles the short firmware response and redacts authentication data', async () => {
    const wire = new Wire()
    const { session, log } = await setup(wire)
    wire.handle = (id) => wire.inject(commandFrame(0x100 | id, Uint8Array.of(1, 0, 2, 0, 3, 0)))
    expect(await session.configure((cmd) => cmd(0))).toEqual([1, 0, 2, 0, 3, 0])
    wire.handle = (id) => wire.respond(id)
    await session.configure((cmd) => cmd(0xa8, [0x48, 0x69]))
    expect(log).toHaveBeenCalledWith('TX', '0xa8 [redacted]')
  })

  it('runs simulated edits through the full session and stops reports after disconnect', async () => {
    vi.useFakeTimers()
    const { session, sample } = await setup(new Simulator(sensor))
    expect(await session.configure(sensor.read)).toEqual({ value: 6 })
    await session.configure((cmd) => sensor.write(cmd, { value: 4 }, { value: 6 }))
    expect(await session.configure(sensor.read)).toEqual({ value: 4 })
    await session.disconnect()
    await vi.advanceTimersByTimeAsync(200)
    expect(sample).toHaveBeenCalledOnce()
  })
})
