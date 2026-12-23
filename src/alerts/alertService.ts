import type { AlertEvent } from '../domain/timerEngine'
import type { Settings } from '../domain/types'
import { closeNotifications, showNotification } from './notification'
import { playSound, stopSound } from './sound'
import { repeatPattern, stopVibration, vibrate } from './vibration'

const MAX_RING_SECONDS = 60

function message(event: AlertEvent): [title: string, body: string] {
  switch (event.kind) {
    case 'step':
      return [`${event.ended} 종료`, `이어서 '${event.next}' 타이머를 시작했습니다.`]
    case 'confirm':
      return [`${event.ended} 종료`, `확인을 누르면 '${event.next}' 타이머를 시작합니다.`]
    case 'finished':
      return [`${event.ended} 종료`, '시간이 다 되었습니다.']
  }
}

/** 자동 진행은 한 번, 확인이 필요한 알림은 끌 때까지 최대 1분 반복한다. */
export function ring(event: AlertEvent, settings: Settings) {
  const once = event.kind === 'step'
  const { sound, vibration, notification } = settings
  playSound(sound, once ? undefined : MAX_RING_SECONDS).catch((e) => console.warn('소리 재생 실패', e))
  if (vibration.enabled) {
    vibrate(once ? vibration.pattern : repeatPattern(vibration.pattern, MAX_RING_SECONDS * 1000))
  }
  if (notification.enabled) {
    const [title, body] = message(event)
    showNotification(title, body, vibration.enabled ? vibration.pattern : null).catch((e) =>
      console.warn('알림 표시 실패', e),
    )
  }
}

export function silence() {
  stopSound()
  stopVibration()
  closeNotifications().catch(() => {})
}
