import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * `VITE_BASE_PATH` lets the same build work both at the domain root
 * (Vercel, Netlify) and in a GitHub Pages sub-folder (`/repo-name/`).
 */
export default defineConfig(() => {
  const base = process.env.VITE_BASE_PATH?.trim() || '/'

  return {
    base,
    plugins: [react()],
    server: {
      port: 5173,
      host: true,
      watch: {
        // служебные папки не должны попадать в watcher:
        // .venv — тысячи файлов, .screens/.piptmp — профили тестового браузера
        ignored: [
          '**/.venv/**',
          '**/.screens/**',
          '**/.piptmp/**',
          '**/__pycache__/**',
          '**/dist/**',
          '**/*.session',
        ],
      },
    },
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      target: 'es2020',
      sourcemap: false,
    },
  }
})
