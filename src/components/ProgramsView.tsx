import { useState } from 'react'
import { formatDuration } from '../domain/duration'
import { buildRunSteps, moveItem } from '../domain/library'
import type { Advance, Preset, Program, ProgramStep } from '../domain/types'
import type { TimerControls } from '../hooks/useTimer'
import styles from './List.module.css'

interface Props {
  programs: Program[]
  presets: Preset[]
  onChange: (programs: Program[]) => void
  busy: boolean
  onRun: TimerControls['start']
}

export function ProgramsView({ programs, presets, onChange, busy, onRun }: Props) {
  const [editing, setEditing] = useState<Program | null>(null)

  if (editing) {
    return (
      <ProgramEditor
        initial={editing}
        presets={presets}
        onCancel={() => setEditing(null)}
        onSave={(saved) => {
          const exists = programs.some((p) => p.id === saved.id)
          onChange(exists ? programs.map((p) => (p.id === saved.id ? saved : p)) : [...programs, saved])
          setEditing(null)
        }}
      />
    )
  }

  return (
    <>
      <div className={styles.head}>
        <h2>프로그램</h2>
        <button
          type="button"
          disabled={presets.length === 0}
          onClick={() => setEditing({ id: crypto.randomUUID(), name: '', steps: [{ presetId: presets[0].id, advance: 'auto' }] })}
        >새 프로그램</button>
      </div>
      {presets.length === 0 ? (
        <p className={styles.empty}>프로그램은 프리셋을 이어 붙여 만듭니다. 프리셋을 먼저 만들어 주세요.</p>
      ) : (
        programs.length === 0 && <p className={styles.empty}>여러 프리셋을 순서대로 실행합니다. 예: 물 끓이기 5분 → 면 3분</p>
      )}
      <ul className={styles.list}>
        {programs.map((p) => {
          const steps = buildRunSteps(p, presets)
          return (
            <li key={p.id}>
              <div className={styles.info}>
                <strong>{p.name}</strong>
                <span>
                  {steps ? steps.map((s) => `${s.name} ${formatDuration(s.durationMs)}`).join(' → ') : '삭제된 프리셋이 있습니다. 단계를 수정해 주세요.'}
                </span>
              </div>
              <div className={styles.buttons}>
                <button type="button" disabled={busy || !steps} aria-label={`${p.name} 시작`} onClick={() => steps && onRun(p.name, steps)}>시작</button>
                <button type="button" aria-label={`${p.name} 수정`} onClick={() => setEditing(p)}>수정</button>
                <button
                  type="button"
                  aria-label={`${p.name} 삭제`}
                  onClick={() => confirm(`'${p.name}' 프로그램을 삭제할까요?`) && onChange(programs.filter((x) => x.id !== p.id))}
                >삭제</button>
              </div>
            </li>
          )
        })}
      </ul>
      {busy && programs.length > 0 && <p className={styles.empty}>다른 타이머가 실행 중입니다. 초기화한 뒤 시작할 수 있습니다.</p>}
    </>
  )
}

interface EditorProps {
  initial: Program
  presets: Preset[]
  onSave: (program: Program) => void
  onCancel: () => void
}

function ProgramEditor({ initial, presets, onSave, onCancel }: EditorProps) {
  const [name, setName] = useState(initial.name)
  const [steps, setSteps] = useState<ProgramStep[]>(initial.steps)
  const patch = (i: number, change: Partial<ProgramStep>) =>
    setSteps(steps.map((s, j) => (j === i ? { ...s, ...change } : s)))
  const valid = name.trim() !== '' && buildRunSteps({ ...initial, steps }, presets) !== null

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSave({ id: initial.id, name: name.trim(), steps })
      }}
    >
      <h2>{initial.name ? '프로그램 수정' : '새 프로그램'}</h2>
      <label className={styles.field}>
        이름
        <input autoFocus maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <ol className={styles.steps}>
        {steps.map((step, i) => (
          <li key={i}>
            <div className={styles.stepRow}>
              <select aria-label={`${i + 1}단계 프리셋`} value={step.presetId} onChange={(e) => patch(i, { presetId: e.target.value })}>
                {!presets.some((p) => p.id === step.presetId) && <option value={step.presetId}>프리셋을 선택하세요</option>}
                {presets.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({formatDuration(p.durationMs)})</option>
                ))}
              </select>
              <button type="button" aria-label={`${i + 1}단계 위로`} disabled={i === 0} onClick={() => setSteps(moveItem(steps, i, i - 1))}>↑</button>
              <button type="button" aria-label={`${i + 1}단계 아래로`} disabled={i === steps.length - 1} onClick={() => setSteps(moveItem(steps, i, i + 1))}>↓</button>
              <button type="button" aria-label={`${i + 1}단계 삭제`} disabled={steps.length === 1} onClick={() => setSteps(steps.filter((_, j) => j !== i))}>삭제</button>
            </div>
            {i < steps.length - 1 && (
              <label className={styles.advance}>
                끝나면
                <select value={step.advance} onChange={(e) => patch(i, { advance: e.target.value as Advance })}>
                  <option value="auto">바로 다음 단계 시작</option>
                  <option value="confirm">확인을 누르면 다음 단계 시작</option>
                </select>
              </label>
            )}
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => setSteps([...steps, { presetId: presets[0].id, advance: 'auto' }])} disabled={presets.length === 0}>단계 추가</button>
      <div className={styles.formActions}>
        <button type="submit" className="primary" disabled={!valid}>저장</button>
        <button type="button" onClick={onCancel}>취소</button>
      </div>
    </form>
  )
}
