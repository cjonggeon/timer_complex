import { useCallback, useEffect, useRef, useState } from 'react'
import { ring, silence } from '../alerts/alertService'
import { prepareSound, unlockAudio } from '../alerts/sound'
import { alertFor, IDLE, timerReducer, type TimerAction, type TimerState } from '../domain/timerEngine'
import type { RunStep, Settings } from '../domain/types'
import { localRepository as repo } from '../storage/localRepository'

/** 앱이 닫힌 사이 끝난 타이머는 이 시간 안에 끝난 경우에만 알림을 울린다. */
const RESTORE_ALERT_WINDOW_MS = 60_000

export interface TimerControls {
  start(title: string, steps: RunStep[]): void
  pause(): void
  resume(): void
  confirm(): void
  reset(): void
  tick(): void
}

export function useTimer(settings: Settings | null) {
  const [state, setState] = useState<TimerState>(IDLE)
  const [ready, setReady] = useState(false)
  const stateRef = useRef(state)
  const settingsRef = useRef(settings)
  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  const dispatch = useCallback((action: TimerAction) => {
    const prev = stateRef.current
    const next = timerReducer(prev, action)
    if (next === prev) return
    stateRef.current = next
    setState(next)
    repo.saveTimer(next).catch((e) => console.warn('타이머 상태 저장 실패', e))
    const event = alertFor(prev, next)
    if (event && settingsRef.current) ring(event, settingsRef.current)
  }, [])

  const hasSettings = settings !== null
  useEffect(() => {
    if (!hasSettings) return
    let active = true
    repo.loadTimer().then((saved) => {
      if (!active) return
      const now = Date.now()
      const caughtUp = timerReducer(saved, { type: 'tick', now })
      const missed =
        (caughtUp.status === 'finished' || caughtUp.status === 'awaitingConfirm') &&
        now - caughtUp.endedAt > RESTORE_ALERT_WINDOW_MS
      stateRef.current = missed ? caughtUp : saved
      setState(stateRef.current)
      setReady(true)
      dispatch({ type: 'tick', now })
    })
    return () => {
      active = false
    }
  }, [hasSettings, dispatch])

  const running = state.status === 'running'
  useEffect(() => {
    if (!running) return
    const worker = new Worker(new URL('../workers/ticker.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = () => dispatch({ type: 'tick', now: Date.now() })
    worker.postMessage(true)
    return () => worker.terminate()
  }, [running, dispatch])

  const [controls] = useState<TimerControls>(() => {
    const begin = () => {
      silence()
      unlockAudio()
      if (settingsRef.current) void prepareSound(settingsRef.current.sound)
    }
    return {
      start(title, steps) {
        begin()
        dispatch({ type: 'start', title, steps, now: Date.now() })
      },
      pause() {
        dispatch({ type: 'pause', now: Date.now() })
      },
      resume() {
        begin()
        dispatch({ type: 'resume', now: Date.now() })
      },
      confirm() {
        begin()
        dispatch({ type: 'confirm', now: Date.now() })
      },
      reset() {
        silence()
        dispatch({ type: 'reset' })
      },
      tick() {
        dispatch({ type: 'tick', now: Date.now() })
      },
    }
  })

  return { state, ready, controls }
}
