// VS Code 터미널처럼 드라이브 문자가 소문자(c:)인 경로에서는 Vitest가 두 번 로드되어 실패한다.
// 드라이브 문자를 대문자로 맞춘 뒤 실행한다.
import { spawnSync } from 'node:child_process'

const cwd = process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase())
const { status } = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', ...process.argv.slice(2)], {
  cwd,
  stdio: 'inherit',
})
process.exit(status ?? 1)
