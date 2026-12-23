const TAG = 'timer-complex'

export const canNotify = () => 'Notification' in window && 'serviceWorker' in navigator

export function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Service Worker 등록 실패', e))
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!canNotify()) return false
  return (await Notification.requestPermission()) === 'granted'
}

/** Android Chrome은 new Notification()을 지원하지 않아 Service Worker를 통해 띄운다. */
export async function showNotification(title: string, body: string, vibration: number[] | null) {
  if (!canNotify() || Notification.permission !== 'granted') return
  const reg = await navigator.serviceWorker.getRegistration()
  // vibrate와 renotify는 TypeScript 기본 타입에 없지만 Android Chrome이 지원한다.
  const options = {
    body,
    tag: TAG,
    renotify: true,
    icon: './icon-192.png',
    ...(vibration ? { vibrate: vibration } : {}),
  } as NotificationOptions
  await reg?.showNotification(title, options)
}

export async function closeNotifications() {
  if (!canNotify()) return
  const reg = await navigator.serviceWorker.getRegistration()
  for (const n of (await reg?.getNotifications({ tag: TAG })) ?? []) n.close()
}
