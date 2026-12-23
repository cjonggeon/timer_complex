import type { RunStep } from './types'

interface Run {
  title: string
  steps: RunStep[]
  index: number
}

export type TimerState =
  | { status: 'idle' }
  | (Run & { status: 'running'; endsAt: number })
  | (Run & { status: 'paused'; remainingMs: number })
  | (Run & { status: 'awaitingConfirm'; endedAt: number })
  | (Run & { status: 'finished'; endedAt: number })

export type TimerAction =
  | { type: 'start'; title: string; steps: RunStep[]; now: number }
  | { type: 'tick'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  | { type: 'confirm'; now: number }
  | { type: 'reset' }

export const IDLE: TimerState = { status: 'idle' }

/** 종료 시각을 지난 단계를 모두 처리한다. 다음 단계는 앞 단계의 종료 시각부터 시작해 오차가 쌓이지 않는다. */
function advance(state: TimerState, now: number): TimerState {
  if (state.status !== 'running' || now < state.endsAt) return state
  const { title, steps } = state
  let { index, endsAt } = state
  while (now >= endsAt) {
    const run = { title, steps, index }
    if (index === steps.length - 1) return { ...run, status: 'finished', endedAt: endsAt }
    if (steps[index].advance === 'confirm') return { ...run, status: 'awaitingConfirm', endedAt: endsAt }
    index += 1
    endsAt += steps[index].durationMs
  }
  return { title, steps, index, status: 'running', endsAt }
}

export function timerReducer(state: TimerState, action: TimerAction): TimerState {
  switch (action.type) {
    case 'start': {
      const { title, steps, now } = action
      if (steps.length === 0 || steps.some((s) => !(s.durationMs > 0))) return state
      return { status: 'running', title, steps, index: 0, endsAt: now + steps[0].durationMs }
    }
    case 'tick':
      return advance(state, action.now)
    case 'pause': {
      // 틱보다 먼저 일시정지가 눌려도 이미 끝난 단계를 놓치지 않는다.
      const current = advance(state, action.now)
      if (current.status !== 'running') return current
      const { title, steps, index, endsAt } = current
      return { status: 'paused', title, steps, index, remainingMs: endsAt - action.now }
    }
    case 'resume': {
      if (state.status !== 'paused') return state
      const { title, steps, index, remainingMs } = state
      return { status: 'running', title, steps, index, endsAt: action.now + remainingMs }
    }
    case 'confirm': {
      if (state.status !== 'awaitingConfirm') return state
      const { title, steps } = state
      const index = state.index + 1
      return { status: 'running', title, steps, index, endsAt: action.now + steps[index].durationMs }
    }
    case 'reset':
      return IDLE
  }
}

export function remainingAt(state: TimerState, now: number): number {
  if (state.status === 'running') return Math.max(0, state.endsAt - now)
  if (state.status === 'paused') return state.remainingMs
  return 0
}

export type AlertEvent =
  | { kind: 'step'; ended: string; next: string }
  | { kind: 'confirm'; ended: string; next: string }
  | { kind: 'finished'; ended: string }

/** 상태 변화에서 울려야 할 알림을 구한다. 여러 단계가 한꺼번에 지나가도 하나만 반환한다. */
export function alertFor(prev: TimerState, next: TimerState): AlertEvent | null {
  if (prev.status !== 'running' || next === prev || next.status === 'idle') return null
  if (next.status === 'finished') return { kind: 'finished', ended: next.steps[next.index].name }
  if (next.status === 'awaitingConfirm') {
    return { kind: 'confirm', ended: next.steps[next.index].name, next: next.steps[next.index + 1].name }
  }
  if (next.steps === prev.steps && next.index > prev.index) {
    return { kind: 'step', ended: next.steps[next.index - 1].name, next: next.steps[next.index].name }
  }
  return null
}

/** 저장소에서 읽은 값이 올바른 실행 상태인지 확인한다. */
export function parseTimerState(value: unknown): TimerState {
  if (typeof value !== 'object' || value === null) return IDLE
  const s = value as Record<string, unknown>
  const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v)
  const stepsOk =
    typeof s.title === 'string' &&
    Array.isArray(s.steps) &&
    s.steps.length > 0 &&
    s.steps.every(
      (x) =>
        x &&
        typeof x.name === 'string' &&
        num(x.durationMs) &&
        x.durationMs > 0 &&
        (x.advance === 'auto' || x.advance === 'confirm'),
    )
  if (!stepsOk) return IDLE
  const count = (s.steps as unknown[]).length
  if (!Number.isInteger(s.index) || (s.index as number) < 0 || (s.index as number) >= count) return IDLE
  const ok =
    (s.status === 'running' && num(s.endsAt)) ||
    (s.status === 'paused' && num(s.remainingMs)) ||
    (s.status === 'finished' && num(s.endedAt)) ||
    (s.status === 'awaitingConfirm' && num(s.endedAt) && (s.index as number) < count - 1)
  return ok ? (value as TimerState) : IDLE
}
