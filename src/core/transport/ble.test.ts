import { afterEach, expect, it, vi } from 'vitest'
import { createTransport } from './factory'
import { Session } from '../session'
import { ld2410s } from '../../sensors/ld2410s'

afterEach(() => vi.unstubAllGlobals())

function characteristic(id: string, write: boolean, notify: boolean) {
  return Object.assign(new EventTarget(), {
    uuid: '0000' + id + '-0000-1000-8000-00805f9b34fb',
    properties: { write, notify },
    writeValueWithResponse: vi.fn(async () => {}),
    startNotifications: vi.fn(async () => {}),
    stopNotifications: vi.fn(async () => {}),
  })
}

function setup(...chars: ReturnType<typeof characteristic>[]) {
  const server = {
    disconnect: vi.fn(),
    getPrimaryService: async () => ({ getCharacteristics: async () => chars }),
  }
  const device = Object.assign(new EventTarget(), { gatt: { connect: async () => server } })
  vi.stubGlobal('navigator', { bluetooth: { requestDevice: async () => device } })
  const transport = createTransport(ld2410s, {
    kind: 'ble-uart', preset: 'ffe0_2', serviceUUID: '', txCharacteristicUUID: '', rxCharacteristicUUID: '',
  })
  const session = new Session(ld2410s, transport, {
    sample: vi.fn(), log: vi.fn(), disconnected: vi.fn(),
  })
  return { transport, session, server }
}

it.each(['selected', 'reversed', 'shared'])('connects the %s FFE0 layout', async layout => {
  const tx = characteristic(layout === 'reversed' ? 'ffe2' : 'ffe1', true, layout === 'shared')
  const rx = layout === 'shared' ? tx : characteristic(layout === 'reversed' ? 'ffe1' : 'ffe2', false, true)
  const { transport, session } = setup(...(tx === rx ? [tx] : [tx, rx]))
  await session.connect()
  expect(rx.startNotifications).toHaveBeenCalledOnce()
  await transport.send(Uint8Array.of(1, 2))
  expect(tx.writeValueWithResponse).toHaveBeenCalledOnce()
  await session.disconnect()
})

it('preserves the failing GATT stage without opening a configuration session', async () => {
  const tx = characteristic('ffe1', true, false)
  const rx = characteristic('ffe2', false, true)
  rx.startNotifications.mockRejectedValueOnce(Error('GATT Error: Not supported.'))
  const { session, server } = setup(tx, rx)
  await expect(session.connect()).rejects.toThrow(/Start notifications on 0000ffe2.*GATT Error: Not supported/)
  expect(server.disconnect).toHaveBeenCalledOnce()
  expect(tx.writeValueWithResponse).not.toHaveBeenCalled()
  await expect(session.configure(ld2410s.read)).rejects.toThrow('Disconnected')
})

it('fails before subscribing when no characteristic supports notifications', async () => {
  const tx = characteristic('ffe1', true, false)
  const { session } = setup(tx)
  await expect(session.connect()).rejects.toThrow(/ffe1 write/)
  expect(tx.startNotifications).not.toHaveBeenCalled()
})
