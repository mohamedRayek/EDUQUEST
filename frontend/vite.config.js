import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The Spring Boot API runs on 8092. Everything under /api is proxied there so
// the browser never makes a cross-origin request in development.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8092',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, '')
      },
      '/uploads': {
        target: 'http://localhost:8092',
        changeOrigin: true
      }
    }
  }
})
