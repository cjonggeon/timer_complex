import { useEffect, useState } from 'react'
import { remainingAt, type TimerState } from '../domain/timerEngine'
import type { ClockFace } from './ClockFace'

interface Props {
  face: ClockFace
  state: Exclude<TimerState, { status: 'idle' }>
  showMs: boolean
  onTick: () => void
}

/** 화면이 그려질 때마다 남은 시간을 다시 계산한다. 매 프레임 갱신은 이 컴포넌트 안에서만 일어난다. */
export function LiveClock({ face: Face, state, showMs, onTick }: Props) {
  const [now, setNow] = useState(() => Date.now())
  const running = state.status === 'running'

  useEffect(() => {
    if (!running) return
    let id = requestAnimationFrame(function frame() {
      setNow(Date.now())
      onTick()
      id = requestAnimationFrame(frame)
    })
    return () => cancelAnimationFrame(id)
  }, [running, onTick])

  const totalMs = state.steps[state.index].durationMs
  return (
    <Face
      remainingMs={Math.min(totalMs, remainingAt(state, now))}
      totalMs={totalMs}
      showMs={showMs}
      status={state.status}
    />
  )
}
