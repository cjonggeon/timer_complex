import { useState } from 'react'
import { formatDuration } from '../domain/duration'
import { programsUsing } from '../domain/library'
import type { Preset, Program } from '../domain/types'
import type { TimerControls } from '../hooks/useTimer'
import { DurationInput } from './DurationInput'
import styles from './List.module.css'

interface Props {
  presets: Preset[]
  programs: Program[]
  onChange: (presets: Preset[]) => void
  showMs: boolean
  busy: boolean
  onRun: TimerControls['start']
}

export function PresetsView({ presets, programs, onChange, showMs, busy, onRun }: Props) {
  const [editing, setEditing] = useState<Preset | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  if (editing) {
    const exists = presets.some((p) => p.id === editing.id)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const saved = { ...editing, name: editing.name.trim() }
          onChange(exists ? presets.map((p) => (p.id === saved.id ? saved : p)) : [...presets, saved])
          setEditing(null)
        }}
      >
        <h2>{exists ? '프리셋 수정' : '새 프리셋'}</h2>
        <label className={styles.field}>
          이름
          <input
            autoFocus
            maxLength={40}
            value={editing.name}
            onChange={(e) => setEditing({ ...editing, name: e.target.value })}
          />
        </label>
        <DurationInput
          value={editing.durationMs}
          onChange={(durationMs) => setEditing({ ...editing, durationMs })}
          showMs={showMs}
        />
        <div className={styles.formActions}>
          <button type="submit" className="primary" disabled={!editing.name.trim() || editing.durationMs <= 0}>저장</button>
          <button type="button" onClick={() => setEditing(null)}>취소</button>
        </div>
      </form>
    )
  }

  const remove = (preset: Preset) => {
    const users = programsUsing(preset.id, programs)
    if (users.length > 0) {
      const names = users.map((p) => `'${p.name}'`).join(', ')
      setNotice(`'${preset.name}' 프리셋은 프로그램 ${names}에서 사용 중이라 삭제할 수 없습니다. 프로그램에서 먼저 빼 주세요.`)
    } else if (confirm(`'${preset.name}' 프리셋을 삭제할까요?`)) {
      setNotice(null)
      onChange(presets.filter((p) => p.id !== preset.id))
    }
  }

  return (
    <>
      <div className={styles.head}>
        <h2>프리셋</h2>
        <button type="button" onClick={() => {
          setNotice(null)
          setEditing({ id: crypto.randomUUID(), name: '', durationMs: 180_000 })
        }}>새 프리셋</button>
      </div>
      {notice && <p className={styles.notice} role="alert">{notice}</p>}
      {presets.length === 0 && <p className={styles.empty}>자주 쓰는 시간을 저장해 두면 한 번에 시작할 수 있습니다.</p>}
      <ul className={styles.list}>
        {presets.map((p) => (
          <li key={p.id}>
            <div className={styles.info}>
              <strong>{p.name}</strong>
              <span>{formatDuration(p.durationMs)}</span>
            </div>
            <div className={styles.buttons}>
              <button
                type="button"
                disabled={busy}
                aria-label={`${p.name} 시작`}
                onClick={() => onRun(p.name, [{ name: p.name, durationMs: p.durationMs, advance: 'auto' }])}
              >시작</button>
              <button type="button" aria-label={`${p.name} 수정`} onClick={() => {
                setNotice(null)
                setEditing(p)
              }}>수정</button>
              <button type="button" aria-label={`${p.name} 삭제`} onClick={() => remove(p)}>삭제</button>
            </div>
          </li>
        ))}
      </ul>
      {busy && presets.length > 0 && <p className={styles.empty}>다른 타이머가 실행 중입니다. 초기화한 뒤 시작할 수 있습니다.</p>}
    </>
  )
}
