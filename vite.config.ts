import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// 상대 경로를 쓰면 GitHub Pages의 하위 경로(/저장소이름/)에서도 그대로 동작한다.
export default defineConfig({
  base: './',
  plugins: [react()],
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
