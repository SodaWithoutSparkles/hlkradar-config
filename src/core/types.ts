export type Settings = Record<string, number>
export interface Field {
  key: string
  label: string
  group: string
  min: number
  max: number
  step?: number
  unit?: string
  options?: Record<number, string>
  readonly?: boolean
  reboot?: boolean
}
export interface Target {
  x: number
  y: number
  speed: number
  resolution: number
}
export interface Sample {
  presence?: string
  distanceCm?: number
  light?: number
  energy?: Record<string, number[]>
  rawEnergy?: number[]
  targets?: Target[]
  progress?: number
}
export type Command = (id: number, payload?: number[]) => Promise<number[]> // returns payload AFTER ack word and status (except S firmware length 8, strip word only)
export interface Sensor {
  id: string
  name: string
  description: string
  baud: number
  frames: ('minimal' | 'standard' | 'tracking')[]
  validate?: (settings: Settings) => void
  pacingMs?: number
  timeoutMs?: number
  fields: Field[]
  zones?: boolean
  engineering?: (cmd: Command, enabled: boolean) => Promise<void>
  decode: (frame: Uint8Array) => Sample | null // whole report incl header and footer
  firmware: (cmd: Command) => Promise<string>
  read: (cmd: Command) => Promise<Settings>
  write: (cmd: Command, draft: Settings, previous: Settings) => Promise<void>
  simulate: () => {
    report: (tick: number) => number[]
    reply: (id: number, payload: number[]) => number[] | null
  } // whole report, ack payload AFTER status, null for unsupported, session handles FF/FE
}
