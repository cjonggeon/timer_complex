import { describe, expect, it } from 'vitest'
import { mergeSettings } from '../storage/localRepository'
import { DEFAULT_SETTINGS } from '../domain/types'
import { parsePattern, repeatPattern } from './vibration'

describe('진동 패턴', () => {
  it('올바른 입력만 받는다', () => {
    expect(parsePattern('400, 200,400')).toEqual([400, 200, 400])
    for (const bad of ['', 'a', '100,,100', '-1', '6000', '0,100', Array(21).fill(1).join()]) {
      expect(parsePattern(bad)).toBeNull()
    }
  })
  it('반복해도 진동과 쉼의 순서와 길이 제한을 지킨다', () => {
    expect(repeatPattern([100, 50], 2300)).toEqual([100, 1000, 100])
    const long = repeatPattern([10, 10, 10], 60_000)
    expect(long.length).toBeLessThanOrEqual(99)
    expect(long.length % 2).toBe(1)
  })
})

describe('설정 불러오기', () => {
  it('빠진 항목을 기본값으로 채운다', () => {
    expect(mergeSettings(null)).toEqual(DEFAULT_SETTINGS)
    const s = mergeSettings({ sound: { enabled: false }, features: { programs: true } })
    expect(s.sound).toEqual({ ...DEFAULT_SETTINGS.sound, enabled: false })
    expect(s.features).toEqual({ milliseconds: false, programs: true })
  })
})
