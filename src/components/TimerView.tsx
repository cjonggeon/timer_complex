import { useEffect, useState } from 'react'
import { isAudioUnlocked, unlockAudio } from '../alerts/sound'
import { DigitalClock } from '../clock/DigitalClock'
import { LiveClock } from '../clock/LiveClock'
import { formatDuration } from '../domain/duration'
import { buildRunSteps } from '../domain/library'
import type { TimerState } from '../domain/timerEngine'
import type { Preset, Program, Settings } from '../domain/types'
import type { TimerControls } from '../hooks/useTimer'
import { DurationInput } from './DurationInput'
import styles from './TimerView.module.css'

interface Props {
  state: TimerState
  controls: TimerControls
  settings: Settings
  presets: Preset[]
  programs: Program[]
  onSavePreset: (preset: Preset) => void
  draftMs: number
  onDraftChange: (ms: number) => void
}

export function TimerView(props: Props) {
  return props.state.status === 'idle' ? <Setup {...props} /> : <Running {...props} state={props.state} />
}

function Setup({ controls, settings, presets, programs, onSavePreset, draftMs, onDraftChange }: Props) {
  const [name, setName] = useState<string | null>(null)
  const { milliseconds, programs: programsOn } = settings.features
  const runnable = programsOn ? programs.flatMap((p) => {
    const steps = buildRunSteps(p, presets)
    return steps ? [{ ...p, steps }] : []
  }) : []

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          controls.start('타이머', [{ name: '타이머', durationMs: draftMs, advance: 'auto' }])
        }}
      >
        <DurationInput value={draftMs} onChange={onDraftChange} showMs={milliseconds} />
        <div className={styles.actions}>
          <button type="submit" className="primary" disabled={draftMs <= 0}>시작</button>
          {name === null && (
            <button type="button" disabled={draftMs <= 0} onClick={() => setName('')}>프리셋으로 저장</button>
          )}
        </div>
      </form>
      {name !== null && (
        <form
          className={styles.save}
          onSubmit={(e) => {
            e.preventDefault()
            onSavePreset({ id: crypto.randomUUID(), name: name.trim(), durationMs: draftMs })
            setName(null)
          }}
        >
          <input
            autoFocus
            aria-label="프리셋 이름"
            placeholder="프리셋 이름"
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button type="submit" disabled={!name.trim() || draftMs <= 0}>저장</button>
          <button type="button" onClick={() => setName(null)}>취소</button>
        </form>
      )}
      {presets.length > 0 && (
        <section>
          <h2>프리셋</h2>
          <div className={styles.quick}>
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => controls.start(p.name, [{ name: p.name, durationMs: p.durationMs, advance: 'auto' }])}
              >
                <strong>{p.name}</strong>
                <span>{formatDuration(p.durationMs)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {runnable.length > 0 && (
        <section>
          <h2>프로그램</h2>
          <div className={styles.quick}>
            {runnable.map((p) => (
              <button key={p.id} type="button" onClick={() => controls.start(p.name, p.steps)}>
                <strong>{p.name}</strong>
                <span>{p.steps.map((s) => formatDuration(s.durationMs)).join(' → ')}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

function Running({ state, controls, settings }: Props & { state: Exclude<TimerState, { status: 'idle' }> }) {
  const { steps, index, status, title } = state
  const next = steps[index + 1]
  const messages = {
    running: '',
    paused: '일시정지됨',
    awaitingConfirm: `${steps[index].name} 종료`,
    finished: '시간이 다 되었습니다',
  }

  return (
    <div className={styles.running}>
      <h2>{title}</h2>
      {steps.length > 1 && (
        <p className={styles.step}>
          {index + 1}/{steps.length}단계 · {steps[index].name}
        </p>
      )}
      <LiveClock face={DigitalClock} state={state} showMs={settings.features.milliseconds} onTick={controls.tick} />
      <p className={styles.message} role="status">{messages[status]}</p>
      {next && status !== 'finished' && (
        <p className={styles.step}>
          다음: {next.name} ({formatDuration(next.durationMs)})
          {status !== 'awaitingConfirm' && (steps[index].advance === 'auto' ? ' · 자동 시작' : ' · 확인 후 시작')}
        </p>
      )}
      <div className={styles.actions}>
        {status === 'running' && <button type="button" className="primary" onClick={controls.pause}>일시정지</button>}
        {status === 'paused' && <button type="button" className="primary" onClick={controls.resume}>계속</button>}
        {status === 'awaitingConfirm' && (
          <button type="button" className="primary" onClick={controls.confirm}>확인하고 다음 시작</button>
        )}
        {status === 'finished' ? (
          <>
            <button type="button" className="primary" onClick={controls.reset}>확인</button>
            <button type="button" onClick={() => controls.start(title, steps)}>다시 시작</button>
          </>
        ) : (
          <button type="button" onClick={controls.reset}>초기화</button>
        )}
      </div>
      {settings.sound.enabled && status === 'running' && <SoundUnlockHint />}
    </div>
  )
}

/** 새로고침으로 복원된 타이머는 화면을 한 번 조작해야 소리를 낼 수 있다. */
function SoundUnlockHint() {
  const [locked, setLocked] = useState(false)
  useEffect(() => {
    const check = () => setLocked(!isAudioUnlocked())
    const id = setInterval(check, 500)
    window.addEventListener('pointerdown', unlockAudio)
    window.addEventListener('keydown', unlockAudio)
    return () => {
      clearInterval(id)
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
    }
  }, [])
  return locked ? <p className={styles.hint}>화면을 한 번 누르면 종료 소리가 켜집니다.</p> : null
}
