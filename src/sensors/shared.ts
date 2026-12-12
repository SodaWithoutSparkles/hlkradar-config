import type { Command, Field, Settings } from '../core/types'

export function check(
  condition: boolean,
  message = 'Unexpected radar response',
): asserts condition {
  if (!condition) throw new Error(message)
}

export const indices = (length: number) => Array.from({ length }, (_, i) => i)
export const u16 = (b: ArrayLike<number>, i = 0) => b[i] + b[i + 1] * 256
export const u32 = (b: ArrayLike<number>, i = 0) => u16(b, i) + u16(b, i + 2) * 65536
export const le16 = (n: number) => [n & 255, (n >>> 8) & 255]
export const le32 = (n: number) => [...le16(n), ...le16(n >>> 16)]
export const parameters = (keys: number[], values: number[]) =>
  keys.flatMap((key, i) => [...le16(key), ...le32(values[i])])

export const standard = (body: number[]) => [
  0xf4,
  0xf3,
  0xf2,
  0xf1,
  ...le16(body.length),
  ...body,
  0xf8,
  0xf7,
  0xf6,
  0xf5,
]

export function gateFields(
  count: number,
  channels: string[],
  readonly: (key: string, i: number) => boolean,
): Field[] {
  return indices(count).flatMap((i) =>
    channels.map((channel) => ({
      group: 'Gate thresholds',
      key: channel.toLowerCase() + i,
      label: channel + ' ' + i,
      min: 0,
      max: 100,
      readonly: readonly(channel, i),
    })),
  )
}

export function validate(fields: Field[], draft: Settings, previous: Settings) {
  for (const field of fields) {
    const n = draft[field.key]
    if (n === previous[field.key]) continue
    check(
      !field.readonly &&
        Number.isFinite(n) &&
        n >= field.min &&
        n <= field.max &&
        Number.isInteger((n - field.min) / (field.step ?? 1)) &&
        (!field.options || Object.hasOwn(field.options, n)),
      'Invalid setting for ' + field.label,
    )
  }
}

// LD2410C and LD2450 share 0xA0. Its type word differentiates the modules.
export function firmware(type: number) {
  return async (cmd: Command) => {
    const b = await cmd(0xa0)
    check(
      b.length === 8 && u16(b) === type,
      'Unexpected firmware type. Check the selected radar model.',
    )
    const hex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase()
    return [b[3], hex(b[2]), b.slice(4).reverse().map(hex).join('')].join('.')
  }
}
