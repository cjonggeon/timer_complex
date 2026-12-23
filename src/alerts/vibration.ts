export const VIBRATION_PRESETS: { label: string; pattern: number[] }[] = [
  { label: '기본', pattern: [400, 200, 400] },
  { label: '짧게 세 번', pattern: [150, 100, 150, 100, 150] },
  { label: '길게', pattern: [1000] },
  { label: '심장 박동', pattern: [100, 100, 250] },
]

export const canVibrate = () => typeof navigator.vibrate === 'function'

/** "400, 200, 400" 형식(진동, 쉼, 진동…)을 읽는다. 잘못된 입력이면 null. */
export function parsePattern(text: string): number[] | null {
  const parts = text.split(',').map((s) => s.trim())
  if (parts.length > 20 || parts.some((s) => !/^\d{1,4}$/.test(s))) return null
  const pattern = parts.map(Number)
  return pattern.every((n) => n <= 5000) && pattern[0] > 0 ? pattern : null
}

/** 1초 쉬며 maxMs까지 반복하는 패턴. Chrome은 99개를 넘는 항목을 무시하므로 그 안에서 만든다. */
export function repeatPattern(pattern: number[], maxMs: number): number[] {
  // 쉼으로 끝나는 패턴은 이어 붙이면 진동과 쉼이 뒤바뀌므로 마지막 쉼을 뺀다.
  const base = pattern.length % 2 === 0 ? pattern.slice(0, -1) : pattern
  const length = base.reduce((a, b) => a + b, 0) + 1000
  const out = [...base]
  for (let t = length; t + length <= maxMs && out.length + 1 + base.length <= 99; t += length) {
    out.push(1000, ...base)
  }
  return out
}

export function vibrate(pattern: number[]) {
  if (canVibrate()) navigator.vibrate(pattern)
}

export const stopVibration = () => vibrate([])
