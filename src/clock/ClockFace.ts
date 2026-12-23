import type { ComponentType } from 'react'
import type { TimerState } from '../domain/timerEngine'

/** 모든 시계 테마가 받는 값. 테마는 이 props만으로 그린다. */
export interface ClockFaceProps {
  remainingMs: number
  totalMs: number
  showMs: boolean
  status: TimerState['status']
}

export type ClockFace = ComponentType<ClockFaceProps>
