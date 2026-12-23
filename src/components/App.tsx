import { useCallback, useState } from 'react'
import { useStored } from '../hooks/useStored'
import { useTimer } from '../hooks/useTimer'
import { useWakeLock } from '../hooks/useWakeLock'
import { localRepository as repo } from '../storage/localRepository'
import styles from './App.module.css'
import { PresetsView } from './PresetsView'
import { ProgramsView } from './ProgramsView'
import { SettingsView } from './SettingsView'
import { TimerView } from './TimerView'

type Tab = 'timer' | 'presets' | 'programs' | 'settings'

export function App() {
  const [error, setError] = useState<string | null>(null)
  const onError = useCallback((message: string) => setError(message), [])
  const [settings, setSettings] = useStored(repo.loadSettings, repo.saveSettings, onError)
  const [presets, setPresets] = useStored(repo.loadPresets, repo.savePresets, onError)
  const [programs, setPrograms] = useStored(repo.loadPrograms, repo.savePrograms, onError)
  const { state, ready, controls } = useTimer(settings)
  const [tab, setTab] = useState<Tab>('timer')
  const [draftMs, setDraftMs] = useState(5 * 60_000)
  useWakeLock(state.status === 'running')

  const loaded = settings && presets && programs && ready
  const tabs: [Tab, string][] = [
    ['timer', '타이머'],
    ['presets', '프리셋'],
    ...(settings?.features.programs ? ([['programs', '프로그램']] as [Tab, string][]) : []),
    ['settings', '설정'],
  ]

  const run: typeof controls.start = (title, steps) => {
    controls.start(title, steps)
    setTab('timer')
  }
  const busy = state.status !== 'idle' && state.status !== 'finished'

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <h1>Timer Complex</h1>
        <nav className={styles.nav} aria-label="주 메뉴">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </nav>
      </header>
      {error && (
        <div className={styles.error} role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)}>닫기</button>
        </div>
      )}
      {loaded && (
        <main>
          {tab === 'timer' && (
            <TimerView
              state={state}
              controls={controls}
              settings={settings}
              presets={presets}
              programs={programs}
              onSavePreset={(preset) => setPresets([...presets, preset])}
              draftMs={draftMs}
              onDraftChange={setDraftMs}
            />
          )}
          {tab === 'presets' && (
            <PresetsView
              presets={presets}
              programs={programs}
              onChange={setPresets}
              showMs={settings.features.milliseconds}
              busy={busy}
              onRun={run}
            />
          )}
          {tab === 'programs' && (
            <ProgramsView programs={programs} presets={presets} onChange={setPrograms} busy={busy} onRun={run} />
          )}
          {tab === 'settings' && <SettingsView settings={settings} onChange={setSettings} />}
        </main>
      )}
    </div>
  )
}
