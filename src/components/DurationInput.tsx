import { toMs, toParts, type DurationParts } from '../domain/duration'
import styles from './DurationInput.module.css'

const FIELDS: { key: keyof DurationParts; label: string; max: number }[] = [
  { key: 'h', label: '시간', max: 99 },
  { key: 'm', label: '분', max: 59 },
  { key: 's', label: '초', max: 59 },
  { key: 'ms', label: '밀리초', max: 999 },
]

interface Props {
  value: number
  onChange: (ms: number) => void
  showMs: boolean
}

export function DurationInput({ value, onChange, showMs }: Props) {
  const parts = toParts(value)
  // 이미 밀리초가 들어 있는 값은 기능을 꺼도 보이게 해, 보이지 않는 시간이 더해지지 않게 한다.
  const fields = FIELDS.filter((f) => f.key !== 'ms' || showMs || parts.ms > 0)
  return (
    <div className={styles.row}>
      {fields.map(({ key, label, max }) => (
        <label key={key} className={styles.field}>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={String(parts[key])}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const n = Number(e.target.value.replace(/\D/g, ''))
              onChange(toMs({ ...parts, [key]: Math.min(max, n) }))
            }}
            onKeyDown={(e) => {
              const delta = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
              if (!delta) return
              e.preventDefault()
              onChange(toMs({ ...parts, [key]: Math.min(max, Math.max(0, parts[key] + delta)) }))
            }}
          />
          <span>{label}</span>
        </label>
      ))}
    </div>
  )
}
