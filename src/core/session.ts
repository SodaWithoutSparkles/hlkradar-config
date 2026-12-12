import { ConnectionState, DeviceConnection, bytesToHex } from './transport/lib'
import { commandFrame, Framer } from './protocol'
import type { Command, Sample, Sensor } from './types'

interface Hooks {
  sample: (s: Sample) => void
  log: (kind: string, text: string) => void
  disconnected: () => void
}

const label = (id: number) => '0x' + id.toString(16).padStart(2, '0')
const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function describe(frame: Uint8Array) {
  return frame[0] === 0xfd && (frame[6] === 0xa8 || frame[6] === 0xa9)
    ? label(frame[6]) + ' [redacted]'
    : bytesToHex(frame)
}

// A queue belongs to exactly one physical connection. Retired queues cannot
// issue commands on a subsequent connection, even from a delayed callback.
class CommandQueue {
  private operations = Promise.resolve()
  private pending?: { id: number; ack: (frame: Uint8Array) => void; cancel: (error: Error) => void }
  private closed = false
  private uncertain = false
  private bufferLimit = 128
  private lastSend = -Infinity

  constructor(
    private readonly sensor: Sensor,
    private readonly transport: DeviceConnection,
    private readonly log: Hooks['log'],
  ) {}

  close() {
    this.closed = true
    this.pending?.cancel(new Error('Disconnected'))
  }

  receive(frame: Uint8Array) {
    if (frame.length >= 14 && frame[7] === 1 && this.pending?.id === frame[6])
      this.pending.ack(frame)
    else this.log('WARN', 'Unexpected response ' + label(frame[6]))
  }

  private async exchange(id: number, payload: number[] = []) {
    if (this.uncertain && id !== 0xfe) throw new Error('Reconnect to resynchronize with the radar')
    if (payload.length + 2 > this.bufferLimit) throw new Error('Command exceeds device buffer')
    const data = commandFrame(id, Uint8Array.from(payload))
    const pace = this.transport instanceof Simulator ? 0 : (this.sensor.pacingMs ?? 50)
    const wait = this.lastSend + pace - performance.now()
    if (wait > 0) await delay(wait)
    if (this.closed || !this.transport.isConnected) throw new Error('Disconnected')
    this.lastSend = performance.now()
    this.log('TX', describe(data))

    // The ACK can arrive before send resolves, especially over BLE. Wait
    // for both, with a deadline covering even a stalled transport write.
    let sent = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let frame: Uint8Array
    try {
      frame = await new Promise<Uint8Array>((resolve, reject) => {
        let received: Uint8Array | undefined
        this.pending = {
          id,
          ack: (response) => {
            received ??= response
            if (sent) resolve(received)
          },
          cancel: reject,
        }
        timer = setTimeout(
          () => reject(new Error(label(id) + ' timed out. Reconnect to continue.')),
          this.sensor.timeoutMs ?? 2000,
        )
        this.transport.send(data).then(() => {
          sent = true
          if (received) resolve(received)
        }, reject)
      })
    } catch (error) {
      this.uncertain = true
      // An incomplete send may still be in progress. Never append data to it.
      if (!sent) this.closed = true
      this.log('ERROR', String(error))
      throw error
    } finally {
      clearTimeout(timer)
      this.pending = undefined
    }
    this.log('ACK', label(id) + ' · ' + Math.round(performance.now() - this.lastSend) + ' ms')
    // LD2410S manual firmware response has no status word.
    if (id === 0 && frame.length === 18) return Array.from(frame.slice(8, -4))
    const status = frame[8] + 256 * frame[9]
    if (status !== 0) throw new Error('Radar rejected ' + label(id) + ' (status ' + status + ')')
    return Array.from(frame.slice(10, -4))
  }

  configure<T>(fn: (command: Command) => Promise<T>): Promise<T> {
    const result = this.operations.then(async () => {
      if (this.uncertain) throw new Error('Reconnect to resynchronize with the radar')
      const info = await this.exchange(0xff, [1, 0]).catch(async (error) => {
        // Entry may have succeeded even if the enable ACK was lost.
        if (this.uncertain && !this.closed) await this.exchange(0xfe).catch(() => {})
        throw error
      })
      if (info.length >= 4) this.bufferLimit = info[2] + 256 * info[3] || 128
      let active = true
      let chain: Promise<unknown> = Promise.resolve()
      const command: Command = (id, payload) => {
        if (!active) return Promise.reject(new Error('Configuration session ended'))
        const next = chain.then(() => this.exchange(id, payload))
        chain = next
        return next
      }
      try {
        return await fn(command)
      } finally {
        active = false
        // Settle outstanding commands before exiting, including Promise.all
        // batches where the callback failed before the last command resolved.
        await chain.catch(() => {})
        if (!this.closed) {
          try {
            await this.exchange(0xfe)
          } catch (error) {
            this.uncertain = true
            this.log('ERROR', 'Could not exit configuration. Reconnect to continue.')
            throw error
          }
        }
      }
    })
    this.operations = result.then(
      () => {},
      () => {},
    )
    return result
  }
}

export class Session {
  private queue?: CommandQueue
  private listeners: (() => void)[] = []

  constructor(
    private readonly sensor: Sensor,
    private readonly transport: DeviceConnection,
    private readonly hooks: Hooks,
  ) {}

  async connect() {
    if (this.queue) throw new Error('Session already started')
    const framer = new Framer(this.sensor.frames)
    const { log, sample, disconnected } = this.hooks
    const queue = (this.queue = new CommandQueue(this.sensor, this.transport, log))
    let setupError: Error | undefined
    let opening = true
    this.listeners = [
      this.transport.onData((bytes) => {
        const dropped = framer.dropped
        for (const frame of framer.push(bytes)) {
          log('RX', describe(frame))
          if (frame[0] === 0xfd) queue.receive(frame)
          else {
            try {
              const event = this.sensor.decode(frame)
              if (event) sample(event)
              else log('WARN', 'Unrecognized report')
            } catch (error) {
              log('WARN', String(error))
            }
          }
        }
        if (framer.dropped > dropped) log('WARN', 'Dropped bytes: ' + (framer.dropped - dropped))
      }),
      this.transport.onError((error) => {
        if (opening) setupError ??= error
        else log('ERROR', error.message)
      }),
      this.transport.onDisconnect(() => {
        this.retire()
        disconnected()
      }),
    ]
    try {
      await this.transport.connect()
      opening = false
      // The browser transports signal failed opens through onError and
      // resolve connect() even when the user dismissed the picker.
      if (setupError) throw setupError
      if (!this.transport.isConnected) throw new Error('Connection cancelled')
      if (queue !== this.queue) throw new Error('Connection cancelled')
    } catch (error) {
      if (this.queue === queue) this.retire()
      if (!this.queue && this.transport.isConnected) await this.transport.disconnect()
      throw error
    }
  }

  configure<T>(fn: (cmd: Command) => Promise<T>): Promise<T> {
    if (!this.queue) return Promise.reject(new Error('Disconnected'))
    return this.queue.configure(fn)
  }

  private retire() {
    this.queue?.close()
    this.queue = undefined
    for (const unsubscribe of this.listeners.splice(0)) unsubscribe()
  }

  async disconnect() {
    this.retire()
    await this.transport.disconnect()
  }
}

export class Simulator extends DeviceConnection {
  private readonly model: ReturnType<Sensor['simulate']>
  private timer?: ReturnType<typeof setInterval>
  private configuring = false

  constructor(sensor: Sensor) {
    super()
    this.model = sensor.simulate()
    this._deviceName = sensor.name + ' simulator'
  }

  async connect() {
    if (this.isConnected) return
    this.setState(ConnectionState.Connected)
    let tick = 0
    const report = () => {
      if (!this.configuring) this.emitData(Uint8Array.from(this.model.report(tick++)))
    }
    this.timer = setInterval(report, 100)
    report()
  }

  async disconnect() {
    clearInterval(this.timer)
    this.configuring = false
    this.setState(ConnectionState.Disconnected)
  }

  async send(data: Uint8Array) {
    if (!this.isConnected) throw new Error('Disconnected')
    const id = data[6]
    let result: number[] | null = null
    if (id === 0xff) {
      this.configuring = true
      result = [1, 0, 128, 0]
    } else if (id === 0xfe) {
      this.configuring = false
      result = []
    } else if (this.configuring) {
      result = this.model.reply(id, Array.from(data.slice(8, -4)))
    }
    const ack = commandFrame(id | 0x100, Uint8Array.of(result ? 0 : 1, 0, ...(result ?? [])))
    this.emitData(ack.slice(0, 5))
    this.emitData(ack.slice(5))
  }
}
