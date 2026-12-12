import type { Sensor } from '../core/types'
import { ld2410c } from './ld2410c'
import { ld2410s } from './ld2410s'
import { ld2450 } from './ld2450'

import type { Component } from 'vue'

// Only the UI registry knows about Vue. A module can add its own views
// alongside the default monitor, field editor and traffic console.
export interface SensorModule extends Sensor {
  views?: { id: string; label: string; component: Component }[]
}
export const sensors: SensorModule[] = [ld2410c, ld2410s, ld2450]
