import { clockDigits } from '../domain/duration'
import type { ClockFaceProps } from './ClockFace'
import styles from './DigitalClock.module.css'

export function DigitalClock({ remainingMs, totalMs, showMs, status }: ClockFaceProps) {
  const { h, m, s, ms } = clockDigits(remainingMs, showMs)
  const ratio = totalMs > 0 ? remainingMs / totalMs : 0
  return (
    <div className={styles.face} data-status={status}>
      <div className={styles.digits} role="timer" aria-label="남은 시간">
        {h}:{m}:{s}
        {showMs && <span className={styles.ms}>.{ms}</span>}
      </div>
      <div className={styles.track} aria-hidden="true">
        <div className={styles.fill} style={{ transform: `scaleX(${ratio})` }} />
      </div>
    </div>
  )
}
