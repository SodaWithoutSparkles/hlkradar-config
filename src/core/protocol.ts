import type { Sensor } from './types'

// Bound receive carry-over even for corrupt length fields. The largest
// supported data/command area is the LD2410S's 128-byte buffer.
const command = { header: [0xfd, 0xfc, 0xfb, 0xfa], trailer: [4, 3, 2, 1] }
const reports = {
  standard: { header: [0xf4, 0xf3, 0xf2, 0xf1], trailer: [0xf8, 0xf7, 0xf6, 0xf5], fixed: 0 },
  tracking: { header: [0xaa, 0xff, 3, 0], trailer: [0x55, 0xcc], fixed: 30 },
  minimal: { header: [0x6e], trailer: [0x62], fixed: 5 },
}

export function commandFrame(word: number, payload: Uint8Array = new Uint8Array()): Uint8Array {
  const length = payload.length + 2
  if (length > 128) throw new RangeError('Command exceeds the radar buffer')
  return Uint8Array.of(
    ...command.header,
    length,
    0,
    word,
    word >> 8,
    ...payload,
    ...command.trailer,
  )
}

export class Framer {
  private carry: Uint8Array = new Uint8Array()
  private readonly envelopes
  dropped = 0

  constructor(frames: Sensor['frames']) {
    this.envelopes = [{ ...command, fixed: 0 }, ...frames.map((key) => reports[key])]
  }

  push(chunk: Uint8Array): Uint8Array[] {
    const buffer = new Uint8Array(this.carry.length + chunk.length)
    buffer.set(this.carry)
    buffer.set(chunk, this.carry.length)
    const frames: Uint8Array[] = []
    let start = 0
    while (start < buffer.length) {
      const format = this.envelopes.find((f) => f.header[0] === buffer[start])
      const remaining = buffer.length - start
      if (
        format &&
        format.header.every((byte, i) => i >= remaining || buffer[start + i] === byte)
      ) {
        if (!format.fixed && remaining < 6) break
        const size = format.fixed || 10 + buffer[start + 4] + 256 * buffer[start + 5]
        if (format.fixed || (size >= 12 && size <= 138)) {
          if (remaining < size) break
          let end = start + size
          // The LD2410S six-parameter 0x71 example declares 26 instead
          // of 28 body bytes. Only accept the extra bytes with a valid tail.
          if (
            buffer[start] === 0xfd &&
            size === 36 &&
            buffer[start + 6] === 0x71 &&
            buffer[start + 7] === 1 &&
            buffer[end - 4] !== 4
          ) {
            if (remaining < size + 2) break
            end += 2
          }
          if (format.trailer.every((byte, i) => buffer[end - format.trailer.length + i] === byte)) {
            frames.push(buffer.slice(start, end))
            start = end
            continue
          }
        }
      }
      start++
      this.dropped++
    }
    this.carry = buffer.slice(start)
    return frames
  }
}
