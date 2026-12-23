import { useEffect } from 'react'

/** 타이머 실행 중 화면이 꺼지지 않게 한다. 탭을 벗어나면 풀리므로 돌아올 때 다시 요청한다. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let disposed = false

    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const acquired = await navigator.wakeLock.request('screen')
        if (disposed) void acquired.release()
        else lock = acquired
      } catch {
        // 절전 모드 등에서는 거부될 수 있다. 타이머 동작에는 영향이 없다.
      }
    }

    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [active])
}
