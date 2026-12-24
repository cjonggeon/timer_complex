import { clockDigits } from '../domain/duration'
import type { ClockFaceProps } from './ClockFace'
import styles from './DigitalClock.module.css'

/** 글꼴에 따라 숫자마다 폭이 달라 화면이 흔들리므로, 숫자를 한 글자씩 같은 폭의 칸에 넣는다. */
function Digits({ value }: { value: string }) {
  return [...value].map((digit, i) => (
    <span key={i} className={styles.digit}>{digit}</span>
  ))
}

export function DigitalClock({ remainingMs, totalMs, showMs, status }: ClockFaceProps) {
  const { h, m, s, ms } = clockDigits(remainingMs, showMs)
  const ratio = totalMs > 0 ? remainingMs / totalMs : 0
  return (
    <div className={styles.face} data-status={status}>
      <div className={styles.digits} role="timer" aria-label={`남은 시간 ${h}:${m}:${s}`}>
        <Digits value={h} />:<Digits value={m} />:<Digits value={s} />
        {showMs && <span className={styles.ms}>.<Digits value={ms} /></span>}
      </div>
      <div className={styles.track} aria-hidden="true">
        <div className={styles.fill} style={{ transform: `scaleX(${ratio})` }} />
      </div>
    </div>
  )
}
