import { describe, expect, it } from 'vitest'
import { clockDigits, formatDuration, MAX_DURATION_MS, toMs, toParts } from './duration'
import { buildRunSteps, moveItem, programsUsing } from './library'
import { alertFor, IDLE, parseTimerState, remainingAt, timerReducer, type TimerState } from './timerEngine'
import type { Advance, RunStep } from './types'

const step = (name: string, durationMs: number, advance: Advance = 'auto'): RunStep => ({ name, durationMs, advance })
const start = (steps: RunStep[], now = 0) => timerReducer(IDLE, { type: 'start', title: 't', steps, now })
const tick = (s: TimerState, now: number) => timerReducer(s, { type: 'tick', now })

describe('타이머 엔진', () => {
  it('종료 시각을 기준으로 남은 시간을 계산하고 끝낸다', () => {
    const s = start([step('a', 5000)], 1000)
    expect(remainingAt(s, 3000)).toBe(3000)
    expect(tick(s, 5999)).toBe(s)
    expect(tick(s, 6000).status).toBe('finished')
  })

  it('0초이거나 단계가 없으면 시작하지 않는다', () => {
    expect(start([])).toBe(IDLE)
    expect(start([step('a', 0)])).toBe(IDLE)
    expect(start([step('a', NaN)])).toBe(IDLE)
  })

  it('일시정지한 시간은 흐르지 않는다', () => {
    const p = timerReducer(start([step('a', 5000)]), { type: 'pause', now: 2000 })
    expect(remainingAt(p, 99_999)).toBe(3000)
    const r = timerReducer(p, { type: 'resume', now: 10_000 })
    expect(remainingAt(r, 11_000)).toBe(2000)
  })

  it('종료 시각이 지난 뒤 일시정지하면 종료로 처리한다', () => {
    const s = start([step('a', 5000)])
    const p = timerReducer(s, { type: 'pause', now: 5001 })
    expect(p.status).toBe('finished')
    expect(alertFor(s, p)?.kind).toBe('finished')
  })

  it('자동 진행은 앞 단계의 종료 시각부터 이어진다', () => {
    const s = start([step('물', 5000), step('면', 3000)])
    const n = tick(s, 5200)
    expect(n).toMatchObject({ status: 'running', index: 1, endsAt: 8000 })
    expect(alertFor(s, n)).toEqual({ kind: 'step', ended: '물', next: '면' })
  })

  it('확인 단계는 확인을 누른 시각부터 이어진다', () => {
    const s = start([step('물', 5000, 'confirm'), step('면', 3000)])
    const w = tick(s, 60_000)
    expect(w).toMatchObject({ status: 'awaitingConfirm', index: 0 })
    expect(alertFor(s, w)?.kind).toBe('confirm')
    const n = timerReducer(w, { type: 'confirm', now: 70_000 })
    expect(n).toMatchObject({ status: 'running', index: 1, endsAt: 73_000 })
    expect(alertFor(w, n)).toBeNull()
  })

  it('여러 단계가 한꺼번에 지나면 모두 처리하고 알림은 하나다', () => {
    const s = start([step('a', 1000), step('b', 1000), step('c', 1000), step('d', 1000)])
    const mid = tick(s, 2500)
    expect(mid).toMatchObject({ status: 'running', index: 2, endsAt: 3000 })
    expect(alertFor(s, mid)).toEqual({ kind: 'step', ended: 'b', next: 'c' })
    expect(tick(s, 9999)).toMatchObject({ status: 'finished', index: 3, endedAt: 4000 })
  })

  it('밀린 처리도 확인 단계에서 멈춘다', () => {
    const s = start([step('a', 1000), step('b', 1000, 'confirm'), step('c', 1000)])
    expect(tick(s, 9999)).toMatchObject({ status: 'awaitingConfirm', index: 1 })
  })

  it('마지막 단계의 확인 설정은 종료로 처리한다', () => {
    expect(tick(start([step('a', 1000, 'confirm')]), 1000).status).toBe('finished')
  })

  it('초기화는 알림을 울리지 않는다', () => {
    const s = start([step('a', 1000)])
    expect(alertFor(s, timerReducer(s, { type: 'reset' }))).toBeNull()
  })

  it('저장된 상태를 복원하고 잘못된 값은 버린다', () => {
    const s = start([step('a', 1000), step('b', 1000)])
    expect(parseTimerState(JSON.parse(JSON.stringify(s)))).toEqual(s)
    expect(parseTimerState(null)).toBe(IDLE)
    expect(parseTimerState({ ...s, index: 2 })).toBe(IDLE)
    expect(parseTimerState({ ...s, endsAt: 'x' })).toBe(IDLE)
    expect(parseTimerState({ ...s, steps: [{}] })).toBe(IDLE)
    expect(parseTimerState({ ...s, status: 'awaitingConfirm', index: 1, endedAt: 1 })).toBe(IDLE)
  })
})

describe('시간 변환', () => {
  it('밀리초와 시/분/초를 서로 바꾼다', () => {
    const p = { h: 1, m: 2, s: 3, ms: 45 }
    expect(toMs(p)).toBe(3_723_045)
    expect(toParts(3_723_045)).toEqual(p)
    expect(toParts(MAX_DURATION_MS)).toEqual({ h: 99, m: 59, s: 59, ms: 999 })
  })
  it('밀리초를 숨기면 초를 올림한다', () => {
    expect(clockDigits(4001, false).s).toBe('05')
    expect(clockDigits(1, false).s).toBe('01')
    expect(clockDigits(0, false).s).toBe('00')
    expect(clockDigits(59_001, false)).toMatchObject({ m: '01', s: '00' })
    expect(clockDigits(4001, true)).toMatchObject({ s: '04', ms: '001' })
  })
  it('읽기 쉬운 문자열로 바꾼다', () => {
    expect(formatDuration(300_000)).toBe('5분')
    expect(formatDuration(3_900_000)).toBe('1시간 5분')
    expect(formatDuration(180_500)).toBe('3분 0.5초')
    expect(formatDuration(50)).toBe('0.05초')
  })
})

describe('프리셋과 프로그램', () => {
  const presets = [{ id: 'p1', name: '물', durationMs: 5000 }]
  const program = { id: 'g', name: '라면', steps: [{ presetId: 'p1', advance: 'auto' as const }] }
  it('사용 중인 프리셋을 찾는다', () => {
    expect(programsUsing('p1', [program])).toEqual([program])
    expect(programsUsing('p2', [program])).toEqual([])
  })
  it('실행 단계는 프리셋의 복사본이다', () => {
    const steps = buildRunSteps(program, presets)
    presets[0] = { ...presets[0], durationMs: 1 }
    expect(steps).toEqual([step('물', 5000)])
    expect(buildRunSteps(program, [])).toBeNull()
  })
  it('순서를 바꾼다', () => {
    expect(moveItem([1, 2, 3], 0, 1)).toEqual([2, 1, 3])
    expect(moveItem([1, 2, 3], 0, -1)).toEqual([1, 2, 3])
  })
})
