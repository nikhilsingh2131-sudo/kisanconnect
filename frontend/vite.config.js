import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// In dev the browser talks to Vite (5173). Forward /api to the Spring Boot backend,
// otherwise login/register/etc. return 404 from Vite itself.
// Backend run from IDE / mvn  -> http://localhost:8080 (default)
// Backend run via docker compose -> set VITE_PROXY_TARGET=http://localhost:8081
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.VITE_PROXY_TARGET || 'http://localhost:8080'
  return {
    plugins: [react()],
    server: { port: 5173, proxy: { '/api': { target, changeOrigin: true } } },
    preview: { port: 4173, proxy: { '/api': { target, changeOrigin: true } } }
  }
})
