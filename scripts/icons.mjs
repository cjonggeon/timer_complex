// 앱 아이콘(PNG)을 그린다. 실행: node scripts/icons.mjs
import { writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

const BG = [20, 26, 24]
const TRACK = [53, 65, 60]
const FG = [127, 209, 172]

function color(x, y) {
  // 좌표는 중심이 0, 가장자리가 ±1. 테두리와 남은 시간(3/4)을 나타내는 호, 중심에서 위로 향한 바늘.
  const r = Math.hypot(x, y)
  if (r > 0.52 && r < 0.66) return x > 0 && y < 0 ? TRACK : FG
  if (Math.abs(x) < 0.05 && y < 0.05 && y > -0.38) return FG
  return BG
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}

for (const size of [192, 512]) {
  const raw = Buffer.alloc(size * (size * 3 + 1))
  const S = 4 // 가장자리를 부드럽게 하기 위한 표본 수
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0]
      for (let i = 0; i < S * S; i++) {
        const c = color(((x + ((i % S) + 0.5) / S) / size) * 2 - 1, ((y + (Math.floor(i / S) + 0.5) / S) / size) * 2 - 1)
        c.forEach((v, k) => (sum[k] += v))
      }
      sum.forEach((v, k) => (raw[y * (size * 3 + 1) + 1 + x * 3 + k] = Math.round(v / (S * S))))
    }
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(size, 0)
  head.writeUInt32BE(size, 4)
  head.set([8, 2, 0, 0, 0], 8)
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  writeFileSync(`public/icon-${size}.png`, Buffer.concat([signature, chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]))
}
