import { ConnectionState, DeviceConnection } from './transport/lib'

export interface ReplayChunk {
  atMs: number
  bytes: Uint8Array
}

// A read-only capture. Leave the connection open after the last chunk so
// callers can inspect the final state, then disconnect and restart as needed.
export class ReplayConnection extends DeviceConnection {
  private readonly chunks: ReplayChunk[]
  private timer?: ReturnType<typeof setTimeout>

  constructor(timeline: readonly ReplayChunk[]) {
    super()
    this._deviceName = 'Capture replay'
    this.chunks = timeline.map(({ atMs, bytes }, i) => {
      if (
        !Number.isFinite(atMs) ||
        atMs < 0 ||
        atMs > 0x7fffffff ||
        (i && atMs < timeline[i - 1].atMs)
      ) {
        throw new RangeError('Replay times must be ordered, non-negative millisecond offsets')
      }
      return { atMs, bytes: bytes.slice() }
    })
  }

  async connect() {
    if (this.isConnected) return
    this.setState(ConnectionState.Connected)
    const start = performance.now()
    let index = 0
    const run = () => {
      while (this.isConnected && index < this.chunks.length) {
        const { atMs, bytes } = this.chunks[index]
        const remaining = start + atMs - performance.now()
        if (remaining > 0) {
          this.timer = setTimeout(run, Math.ceil(remaining))
          return
        }
        index++
        this.emitData(bytes.slice())
      }
    }
    run()
  }

  async disconnect() {
    clearTimeout(this.timer)
    this.setState(ConnectionState.Disconnected)
  }

  async send(_data: Uint8Array): Promise<void> {
    throw new Error('Replay is read-only')
  }
}
