import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // 开发时把 /api 转给后端进程（npm run dev:server，默认 3001 端口）
    proxy: { '/api': 'http://localhost:3001' },
  },
})
