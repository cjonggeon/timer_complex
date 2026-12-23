self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

// 알림을 누르면 열려 있는 타이머 화면으로 이동한다.
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clients) =>
      clients.length > 0 ? clients[0].focus() : self.clients.openWindow('./'),
    ),
  )
})
