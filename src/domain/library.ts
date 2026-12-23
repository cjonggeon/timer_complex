import type { Preset, Program, RunStep } from './types'

export function programsUsing(presetId: string, programs: Program[]): Program[] {
  return programs.filter((p) => p.steps.some((s) => s.presetId === presetId))
}

/** 프로그램의 단계를 실행용으로 복사한다. 없는 프리셋을 가리키면 null. */
export function buildRunSteps(program: Program, presets: Preset[]): RunStep[] | null {
  const steps: RunStep[] = []
  for (const step of program.steps) {
    const preset = presets.find((p) => p.id === step.presetId)
    if (!preset) return null
    steps.push({ name: preset.name, durationMs: preset.durationMs, advance: step.advance })
  }
  return steps.length > 0 ? steps : null
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items
  const copy = [...items]
  copy.splice(to, 0, ...copy.splice(from, 1))
  return copy
}
