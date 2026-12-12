import { defineStore } from 'pinia'
import { ref, computed, shallowRef } from 'vue'
import type { Settings, Sample } from './core/types'
import { Session } from './core/session'
import { createTransport, type Profile } from './core/transport/factory'
import { sensors, type SensorModule } from './sensors'

export const useDevice = defineStore('device', () => {
  const sensor = shallowRef<SensorModule>(
    sensors.find((s) => s.id === localStorage.model) ?? sensors[0],
  )
  const session = shallowRef<Session>()
  const busy = ref(''),
    error = ref(''),
    notice = ref(''),
    firmware = ref(''),
    link = ref(''),
    engineering = ref(false)
  const sample = shallowRef<Sample>({}),
    received = ref(0)
  const draft = ref<Settings>({}),
    snapshot = ref<Settings>({})
  const logs = shallowRef<{ time: string; kind: string; text: string }[]>([])
  const changes = computed(() =>
    sensor.value.fields.filter((f) => draft.value[f.key] !== snapshot.value[f.key]),
  )
  const uncertain = ref(false)
  const ready = computed(() => Object.keys(snapshot.value).length > 0)
  function log(kind: string, text: string) {
    logs.value = [
      { time: new Date().toISOString().slice(11, 23), kind, text },
      ...logs.value.slice(0, 499),
    ]
  }
  function revert() {
    draft.value = { ...snapshot.value }
  }
  function reset() {
    session.value = undefined
    received.value = 0
    sample.value = {}
    engineering.value = false
    uncertain.value = false
    firmware.value = ''
    snapshot.value = {}
    revert()
    notice.value = ''
  }
  async function run(label: string, fn: () => Promise<void>) {
    if (busy.value) return
    error.value = ''
    notice.value = ''
    busy.value = label
    try {
      await fn()
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
      log('ERROR', error.value)
    } finally {
      busy.value = ''
    }
  }
  function check(settings: Settings) {
    for (const f of sensor.value.fields) {
      const n = settings[f.key]
      if (
        !Number.isFinite(n) ||
        n < f.min ||
        n > f.max ||
        Math.abs((n - f.min) / (f.step ?? 1) - Math.round((n - f.min) / (f.step ?? 1))) > 1e-6 ||
        (f.options && !Object.hasOwn(f.options, n))
      )
        throw Error('Invalid value for ' + f.label)
      if (f.readonly && snapshot.value[f.key] !== n) throw Error(f.label + ' is read-only.')
    }
    sensor.value.validate?.(settings)
  }
  function stage(data: unknown) {
    if (
      !ready.value ||
      !data ||
      typeof data !== 'object' ||
      !('version' in data) ||
      data.version !== 1 ||
      !('model' in data) ||
      data.model !== sensor.value.id ||
      !('settings' in data) ||
      !data.settings ||
      typeof data.settings !== 'object' ||
      Array.isArray(data.settings)
    )
      throw Error('Choose a version 1 configuration for ' + sensor.value.name + '.')
    if (Object.keys(data.settings).some((k) => !Object.hasOwn(snapshot.value, k)))
      throw Error('Unknown setting in file.')
    const settings = { ...snapshot.value, ...data.settings }
    check(settings)
    draft.value = settings
    notice.value = 'Imported as a draft. Review before applying.'
  }
  async function read() {
    const current = session.value!
    const model = sensor.value
    const result = await current.configure(async (cmd) => {
      const version = await model.firmware(cmd)
      const settings = await model.read(cmd)
      return { version, settings }
    })
    if (session.value !== current) return
    uncertain.value = false
    firmware.value = result.version
    snapshot.value = result.settings
    revert()
  }
  function connect(profile: Profile) {
    return run('Connecting', async () => {
      reset()
      logs.value = []
      const model = sensor.value
      const transport = createTransport(model, profile)
      const current: Session = new Session(model, transport, {
        sample(s) {
          if (session.value === current) {
            sample.value = s
            received.value++
          }
        },
        log,
        disconnected() {
          if (session.value === current) {
            reset()
            error.value = 'Connection lost. Reconnect and read the device again.'
          }
        },
      })
      session.value = current
      try {
        await current.connect()
      } catch (e) {
        reset()
        await current.disconnect().catch(() => {})
        throw e
      }
      if (session.value !== current) return
      link.value =
        profile.kind === 'demo'
          ? 'Simulator'
          : profile.kind === 'serial'
            ? 'Serial · ' + profile.baudRate
            : 'BLE UART'
      localStorage.model = model.id
      busy.value = 'Reading device'
      await read()
    })
  }
  function apply() {
    return run('Applying changes', async () => {
      if (uncertain.value || !ready.value || !received.value || !changes.value.length)
        throw Error('Read settings and wait for a valid radar report first.')
      const model = sensor.value,
        current = session.value!,
        requested = { ...draft.value }
      check(requested)
      const reboot = changes.value.some((f) => f.reboot)
      try {
        const actual = await current.configure(async (cmd) => {
          await model.write(cmd, requested, snapshot.value)
          return model.read(cmd)
        })
        if (current !== session.value) return
        snapshot.value = actual
        if (changes.value.length)
          throw Error('Readback differs from the draft. Review changes before applying again.')
        notice.value = reboot
          ? 'Settings verified. Restart the radar to activate changes.'
          : 'Settings applied and verified.'
      } catch (e) {
        uncertain.value = true
        throw Error('Some changes may have reached the radar. Read settings again. ' + String(e))
      }
    })
  }
  function toggle() {
    return run('Changing mode', async () => {
      const current = session.value!
      const toggle = sensor.value.engineering
      if (!toggle || !ready.value || !received.value) return
      await current.configure((cmd) => toggle(cmd, !engineering.value))
      if (current === session.value) engineering.value = !engineering.value
    })
  }
  function disconnect() {
    return run('Disconnecting', async () => {
      const current = session.value
      reset()
      await current?.disconnect()
    })
  }
  return {
    sensor,
    session,
    link,
    sample,
    logs,
    received,
    busy,
    error,
    notice,
    changes,
    ready,
    uncertain,
    firmware,
    draft,
    snapshot,
    engineering,
    connect,
    disconnect,
    apply,
    revert,
    toggle,
    stage,
    refresh: () => run('Reading device', read),
  }
})
