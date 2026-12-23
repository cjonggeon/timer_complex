import { parseTimerState } from '../domain/timerEngine'
import { DEFAULT_SETTINGS, type Preset, type Program, type Settings } from '../domain/types'
import type { Repository } from './repository'

const PREFIX = 'timer-complex:'

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key) ?? 'null')
  } catch {
    return null
  }
}

async function write(key: string, value: unknown) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value))
}

/** 이전 버전에서 저장해 빠진 항목이 있어도 기본값으로 채운다. */
export function mergeSettings(value: unknown): Settings {
  const v = (value ?? {}) as Partial<Settings>
  const d = DEFAULT_SETTINGS
  return {
    sound: { ...d.sound, ...v.sound },
    vibration: { ...d.vibration, ...v.vibration },
    notification: { ...d.notification, ...v.notification },
    features: { ...d.features, ...v.features },
  }
}

const list = <T>(value: unknown) => (Array.isArray(value) ? (value as T[]) : [])

export const localRepository: Repository = {
  loadPresets: async () => list<Preset>(read('presets')),
  savePresets: (v) => write('presets', v),
  loadPrograms: async () => list<Program>(read('programs')),
  savePrograms: (v) => write('programs', v),
  loadSettings: async () => mergeSettings(read('settings')),
  saveSettings: (v) => write('settings', v),
  loadTimer: async () => parseTimerState(read('timer')),
  saveTimer: (v) => write('timer', v),
}
