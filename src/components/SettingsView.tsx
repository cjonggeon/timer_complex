import { useEffect, useState } from 'react'
import { canNotify, requestNotificationPermission } from '../alerts/notification'
import { BUILTIN_SOUNDS, playSound, setCustomAudio, stopSound, unlockAudio } from '../alerts/sound'
import { canVibrate, parsePattern, VIBRATION_PRESETS, vibrate } from '../alerts/vibration'
import type { BuiltinSound, Settings } from '../domain/types'
import styles from './SettingsView.module.css'

interface Props {
  settings: Settings
  onChange: (settings: Settings) => void
}

export function SettingsView({ settings, onChange }: Props) {
  return (
    <>
      <SoundSettings settings={settings} onChange={onChange} />
      <VibrationSettings settings={settings} onChange={onChange} />
      <NotificationSettings settings={settings} onChange={onChange} />
      <section>
        <h2>추가 기능</h2>
        <Toggle
          label="밀리초 단위 설정"
          description="밀리초까지 입력하고 표시합니다."
          checked={settings.features.milliseconds}
          onChange={(milliseconds) => onChange({ ...settings, features: { ...settings.features, milliseconds } })}
        />
        <Toggle
          label="프로그램"
          description="여러 프리셋을 이어서 실행합니다."
          checked={settings.features.programs}
          onChange={(programs) => onChange({ ...settings, features: { ...settings.features, programs } })}
        />
      </section>
    </>
  )
}

interface ToggleProps {
  label: string
  description?: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}

function Toggle({ label, description, checked, disabled, onChange }: ToggleProps) {
  return (
    <label className={styles.toggle}>
      <span>
        {label}
        {description && <small>{description}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

function SoundSettings({ settings, onChange }: Props) {
  const { sound } = settings
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const update = (change: Partial<Settings['sound']>) => onChange({ ...settings, sound: { ...sound, ...change } })
  // 설정 화면을 떠나면 미리듣기를 멈춘다.
  useEffect(() => stopSound, [])

  const upload = async (file: File) => {
    setError(null)
    setLoading(true)
    try {
      await setCustomAudio(file)
      update({ source: 'custom', customName: file.name })
    } catch (e) {
      setError(e instanceof Error ? e.message : '파일을 불러오지 못했습니다.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section>
      <h2>소리</h2>
      <Toggle label="소리로 알림" checked={sound.enabled} onChange={(enabled) => {
        stopSound()
        update({ enabled })
      }} />
      {sound.enabled && (
        <fieldset className={styles.group} disabled={loading}>
          <label className={styles.row}>
            <span>알림음</span>
            <select value={sound.source} onChange={(e) => {
              stopSound()
              update({ source: e.target.value as BuiltinSound | 'custom' })
            }}>
              {BUILTIN_SOUNDS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              {sound.customName && <option value="custom">내 파일: {sound.customName}</option>}
            </select>
          </label>
          <label className={styles.row}>
            <span>음량</span>
            <input type="range" min={0.05} max={1} step={0.05} value={sound.volume} onChange={(e) => update({ volume: Number(e.target.value) })} />
          </label>
          <label className={styles.row}>
            <span>내 오디오 파일 <small>10MB 이하</small></span>
            <input type="file" accept="audio/*" onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void upload(file)
            }} />
          </label>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <div className={styles.buttons}>
            <button type="button" onClick={() => {
              unlockAudio()
              void playSound(sound)
            }}>미리듣기</button>
            <button type="button" onClick={stopSound}>멈춤</button>
          </div>
        </fieldset>
      )}
    </section>
  )
}

function VibrationSettings({ settings, onChange }: Props) {
  const { vibration } = settings
  const supported = canVibrate()
  const current = vibration.pattern.join(', ')
  const isPreset = VIBRATION_PRESETS.some((p) => p.pattern.join(', ') === current)
  const [custom, setCustom] = useState(!isPreset)
  const [text, setText] = useState(current)
  const invalid = custom && parsePattern(text) === null
  const setPattern = (pattern: number[]) => onChange({ ...settings, vibration: { ...vibration, pattern } })

  return (
    <section>
      <h2>진동</h2>
      <Toggle
        label="진동으로 알림"
        description={supported ? '진동 기능이 있는 휴대폰에서만 동작합니다.' : '이 브라우저는 진동을 지원하지 않습니다.'}
        checked={supported && vibration.enabled}
        disabled={!supported}
        onChange={(enabled) => onChange({ ...settings, vibration: { ...vibration, enabled } })}
      />
      {supported && vibration.enabled && (
        <div className={styles.group}>
          <label className={styles.row}>
            <span>패턴</span>
            <select value={custom ? 'custom' : current} onChange={(e) => {
              const preset = VIBRATION_PRESETS.find((p) => p.pattern.join(', ') === e.target.value)
              setCustom(!preset)
              if (preset) {
                setPattern(preset.pattern)
                setText(preset.pattern.join(', '))
              }
            }}>
              {VIBRATION_PRESETS.map((p) => <option key={p.label} value={p.pattern.join(', ')}>{p.label}</option>)}
              <option value="custom">직접 입력</option>
            </select>
          </label>
          {custom && (
            <label className={styles.row}>
              <span>진동, 쉼, 진동… <small>밀리초, 쉼표로 구분</small></span>
              <input value={text} aria-invalid={invalid} onChange={(e) => {
                setText(e.target.value)
                const pattern = parsePattern(e.target.value)
                if (pattern) setPattern(pattern)
              }} />
            </label>
          )}
          {invalid && <p className={styles.error} role="alert">1~5000 사이의 숫자를 쉼표로 구분해 20개까지 입력해 주세요. 예: 400, 200, 400</p>}
          <div className={styles.buttons}>
            <button type="button" disabled={invalid} onClick={() => vibrate(vibration.pattern)}>진동 확인</button>
          </div>
        </div>
      )}
    </section>
  )
}

function NotificationSettings({ settings, onChange }: Props) {
  const supported = canNotify()
  const [permission, setPermission] = useState(() => (supported ? Notification.permission : 'denied'))
  const description = !supported
    ? '이 브라우저는 알림을 지원하지 않습니다.'
    : permission === 'denied'
      ? '알림이 차단되어 있습니다. 브라우저의 사이트 설정에서 알림을 허용해 주세요.'
      : '다른 탭이나 앱을 보고 있을 때도 알려 줍니다.'

  return (
    <section>
      <h2>기기 알림</h2>
      <Toggle
        label="알림 표시"
        description={description}
        checked={settings.notification.enabled && permission === 'granted'}
        disabled={!supported || permission === 'denied'}
        onChange={async (enabled) => {
          const granted = enabled && (await requestNotificationPermission())
          setPermission(Notification.permission)
          onChange({ ...settings, notification: { enabled: granted } })
        }}
      />
    </section>
  )
}
