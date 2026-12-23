import type { Preset, Program, Settings } from '../domain/types'
import type { TimerState } from '../domain/timerEngine'

/** 화면은 이 인터페이스만 사용한다. 로그인 기능을 추가할 때 서버 API 구현체로 교체한다. */
export interface Repository {
  loadPresets(): Promise<Preset[]>
  savePresets(presets: Preset[]): Promise<void>
  loadPrograms(): Promise<Program[]>
  savePrograms(programs: Program[]): Promise<void>
  loadSettings(): Promise<Settings>
  saveSettings(settings: Settings): Promise<void>
  loadTimer(): Promise<TimerState>
  saveTimer(state: TimerState): Promise<void>
}
