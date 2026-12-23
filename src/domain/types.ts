export interface Preset {
  id: string
  name: string
  durationMs: number
}

/** 단계가 끝난 뒤의 동작: 바로 다음으로 / 사용자가 확인하면 다음으로 */
export type Advance = 'auto' | 'confirm'

export interface ProgramStep {
  presetId: string
  advance: Advance
}

export interface Program {
  id: string
  name: string
  steps: ProgramStep[]
}

/** 실행 시점에 복사되는 단계. 이후 프리셋을 수정해도 영향받지 않는다. */
export interface RunStep {
  name: string
  durationMs: number
  advance: Advance
}

export type BuiltinSound = 'beep' | 'bell' | 'chime' | 'digital' | 'gong'

export interface Settings {
  sound: {
    enabled: boolean
    source: BuiltinSound | 'custom'
    volume: number
    customName: string | null
  }
  vibration: { enabled: boolean; pattern: number[] }
  notification: { enabled: boolean }
  features: { milliseconds: boolean; programs: boolean }
}

export const DEFAULT_SETTINGS: Settings = {
  sound: { enabled: true, source: 'beep', volume: 0.7, customName: null },
  vibration: { enabled: true, pattern: [400, 200, 400] },
  notification: { enabled: false },
  features: { milliseconds: false, programs: false },
}
