export interface DurationParts {
  h: number
  m: number
  s: number
  ms: number
}

export const MAX_DURATION_MS = 99 * 3_600_000 + 59 * 60_000 + 59_999

export function toMs({ h, m, s, ms }: DurationParts): number {
  return h * 3_600_000 + m * 60_000 + s * 1000 + ms
}

export function toParts(totalMs: number): DurationParts {
  const t = Math.max(0, Math.floor(totalMs))
  return {
    h: Math.floor(t / 3_600_000),
    m: Math.floor(t / 60_000) % 60,
    s: Math.floor(t / 1000) % 60,
    ms: t % 1000,
  }
}

const pad = (n: number, width = 2) => String(n).padStart(width, '0')

/**
 * 남은 시간을 시계에 표시할 숫자로 바꾼다.
 * 밀리초를 숨길 때는 초를 올림해, 0이 보이는 순간과 실제 종료가 일치하게 한다.
 */
export function clockDigits(remainingMs: number, showMs: boolean) {
  const p = toParts(showMs ? Math.ceil(remainingMs) : Math.ceil(remainingMs / 1000) * 1000)
  return { h: pad(p.h), m: pad(p.m), s: pad(p.s), ms: pad(p.ms, 3) }
}

/** 목록 등에 쓰는 표기. 예: "1시간 5분", "3분 0.5초" */
export function formatDuration(totalMs: number): string {
  const { h, m, s, ms } = toParts(totalMs)
  const out: string[] = []
  if (h) out.push(`${h}시간`)
  if (m) out.push(`${m}분`)
  if (s || ms || out.length === 0) {
    out.push(`${ms ? `${s}.${pad(ms, 3).replace(/0+$/, '')}` : s}초`)
  }
  return out.join(' ')
}
