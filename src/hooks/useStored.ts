import { useCallback, useEffect, useState } from 'react'

/** 저장소의 값을 불러오고, 바꿀 때마다 저장한다. 불러오기 전에는 null. */
export function useStored<T>(
  load: () => Promise<T>,
  save: (value: T) => Promise<void>,
  onError: (message: string) => void,
): [T | null, (value: T) => void] {
  const [value, setValue] = useState<T | null>(null)

  useEffect(() => {
    let active = true
    load().then(
      (v) => active && setValue(v),
      () => active && onError('저장된 데이터를 불러오지 못했습니다. 페이지를 새로고침해 주세요.'),
    )
    return () => {
      active = false
    }
  }, [load, onError])

  const update = useCallback(
    (next: T) => {
      setValue(next)
      save(next).catch(() => onError('변경 내용을 저장하지 못했습니다. 브라우저의 저장 공간을 확인해 주세요.'))
    },
    [save, onError],
  )
  return [value, update]
}
