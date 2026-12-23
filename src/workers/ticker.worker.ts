// 백그라운드 탭에서는 화면 쪽 타이머가 크게 느려지므로 워커에서 틱을 보낸다.
let id: ReturnType<typeof setInterval> | undefined

self.onmessage = (e: MessageEvent<boolean>) => {
  clearInterval(id)
  if (e.data) id = setInterval(() => self.postMessage(null), 100)
}
