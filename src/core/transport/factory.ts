import { SerialConnection, BLEConnection, BLE_PRESETS } from './lib'
import { Simulator } from '../session'
import type { Sensor } from '../types'
export type Profile =
  | { kind: 'serial'; baudRate: number }
  | {
      kind: 'ble-uart'
      preset: string
      serviceUUID: string
      txCharacteristicUUID: string
      rxCharacteristicUUID: string
    }
  | { kind: 'demo' }
function uuid(input: string) {
  const value = input.trim().toLowerCase().replace(/^0x/, '')
  if (/^[0-9a-f]{4}$/.test(value)) return '0000' + value + '-0000-1000-8000-00805f9b34fb'
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value))
    throw Error('Enter a 16-bit or 128-bit UUID.')
  return value
}
export function createTransport(sensor: Sensor, profile: Profile) {
  if (profile.kind === 'demo') return new Simulator(sensor)
  if (profile.kind === 'serial') {
    if (!Number.isInteger(profile.baudRate) || profile.baudRate <= 0)
      throw Error('Enter a valid baud rate.')
    return new SerialConnection({ baudRate: profile.baudRate })
  }
  const options = BLE_PRESETS[profile.preset] ?? profile
  return new BLEConnection({
    detectFFELayout: ['ffe0_1', 'ffe0_2', 'ffe1'].includes(profile.preset),
    serviceUUID: uuid(options.serviceUUID),
    txCharacteristicUUID: uuid(options.txCharacteristicUUID),
    rxCharacteristicUUID: uuid(options.rxCharacteristicUUID),
    acceptAllDevices: true,
  })
}
