import type { BuiltinSound, Settings } from '../domain/types'
import { loadCustomAudio, saveCustomAudio } from '../storage/audioStore'

interface Note {
  freq: number
  at: number
  length: number
  type?: OscillatorType
}

/** 효과음은 음원 파일 없이 합성한다. period는 반복 간격(초). */
const SOUNDS: Record<BuiltinSound, { label: string; period: number; notes: Note[] }> = {
  beep: {
    label: '삐삐',
    period: 1.2,
    notes: [0, 0.2, 0.4].map((at) => ({ freq: 880, at, length: 0.13, type: 'square' as const })),
  },
  bell: {
    label: '종',
    period: 2.4,
    notes: [1, 2.76, 5.4].map((k) => ({ freq: 660 * k, at: 0, length: 2 / k })),
  },
  chime: {
    label: '차임',
    period: 2.4,
    notes: [523.25, 659.25, 783.99, 1046.5].map((freq, i) => ({ freq, at: i * 0.22, length: 1 })),
  },
  digital: {
    label: '디지털 알람',
    period: 1,
    notes: [0, 0.12, 0.24, 0.36].map((at) => ({ freq: 2048, at, length: 0.07, type: 'square' as const })),
  },
  gong: {
    label: '징',
    period: 4,
    notes: [1, 1.48, 2.02, 2.71].map((k) => ({ freq: 130 * k, at: 0, length: 3.6 / k })),
  },
}

export const BUILTIN_SOUNDS = (Object.keys(SOUNDS) as BuiltinSound[]).map((id) => ({ id, label: SOUNDS[id].label }))

export const MAX_AUDIO_BYTES = 10 * 1024 * 1024

let ctx: AudioContext | null = null
let customBuffer: AudioBuffer | null = null
let stopCurrent: (() => void) | null = null
let playId = 0

const context = () => (ctx ??= new AudioContext())

/** 브라우저는 사용자가 화면을 조작한 뒤에만 소리를 허용한다. 클릭 처리 중에 호출해야 한다. */
export function unlockAudio() {
  const c = context()
  if (c.state !== 'running') void c.resume().catch(() => {})
}

export const isAudioUnlocked = () => ctx?.state === 'running'

export async function setCustomAudio(file: File): Promise<void> {
  if (file.size > MAX_AUDIO_BYTES) throw new Error('파일이 너무 큽니다. 10MB 이하의 파일을 선택해 주세요.')
  const data = await file.arrayBuffer()
  let decoded: AudioBuffer
  try {
    // decodeAudioData가 원본 버퍼를 비우므로 복사본을 넘긴다.
    decoded = await context().decodeAudioData(data.slice(0))
  } catch {
    throw new Error('재생할 수 없는 파일입니다. 다른 오디오 파일을 선택해 주세요.')
  }
  try {
    await saveCustomAudio(data)
  } catch {
    throw new Error('파일을 저장하지 못했습니다. 브라우저의 저장 공간을 확인해 주세요.')
  }
  customBuffer = decoded
}

/** 종료 순간에 지연되지 않도록 타이머를 시작할 때 미리 불러온다. */
export async function prepareSound(sound: Settings['sound']): Promise<void> {
  if (!sound.enabled || sound.source !== 'custom' || customBuffer) return
  const data = await loadCustomAudio().catch(() => null)
  if (data) customBuffer = await context().decodeAudioData(data).catch(() => null)
}

export function stopSound() {
  playId += 1
  stopCurrent?.()
  stopCurrent = null
}

/**
 * maxSeconds가 있으면 그 시간까지 반복하고, 없으면 한 번만 재생한다.
 * 반복은 오디오 시계에 미리 예약하므로 백그라운드 탭의 타이머 제한을 받지 않는다.
 */
export async function playSound(sound: Settings['sound'], maxSeconds?: number): Promise<void> {
  stopSound()
  if (!sound.enabled) return
  const id = playId
  await prepareSound(sound)
  if (id !== playId) return // 불러오는 동안 꺼졌다.

  const c = context()
  if (c.state !== 'running') void c.resume().catch(() => {})
  const out = c.createGain()
  out.gain.value = sound.volume
  out.connect(c.destination)
  const nodes: AudioScheduledSourceNode[] = []
  const t0 = c.currentTime + 0.02

  if (sound.source === 'custom' && customBuffer) {
    const node = c.createBufferSource()
    node.buffer = customBuffer
    node.loop = maxSeconds !== undefined
    node.connect(out)
    node.start(t0)
    node.stop(t0 + (maxSeconds ?? 10))
    nodes.push(node)
  } else {
    // 사용자 파일을 읽지 못하면 알림을 놓치지 않도록 기본음을 쓴다.
    const { period, notes } = SOUNDS[sound.source === 'custom' ? 'beep' : sound.source]
    const repeats = maxSeconds === undefined ? 1 : Math.ceil(maxSeconds / period)
    for (let r = 0; r < repeats; r++) {
      for (const n of notes) {
        const osc = c.createOscillator()
        const env = c.createGain()
        const at = t0 + r * period + n.at
        osc.type = n.type ?? 'sine'
        osc.frequency.value = n.freq
        env.gain.setValueAtTime(0, at)
        env.gain.linearRampToValueAtTime(n.type === 'square' ? 0.2 : 0.35, at + 0.005)
        env.gain.exponentialRampToValueAtTime(0.001, at + n.length)
        osc.connect(env).connect(out)
        osc.start(at)
        osc.stop(at + n.length)
        nodes.push(osc)
      }
    }
  }
  stopCurrent = () => {
    for (const n of nodes) n.stop()
    out.disconnect()
  }
}
