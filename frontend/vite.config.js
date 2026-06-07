import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // jsPDF carries a dynamic `import("html2canvas")` for its optional
  // `.html()` method, which we never call. Without this stub Vite still
  // bundles the full 200KB html2canvas chunk as dead code. Aliasing it
  // to an empty module drops the chunk entirely.
  resolve: {
    alias: {
      html2canvas: path.resolve(__dirname, 'src/utils/empty-module.js'),
    },
  },
  server: {
    // Proxy /api/* to Django backend in dev.
    // This makes all API calls same-origin (localhost:5173) so cookies
    // are saved and sent automatically — no cross-origin cookie issues.
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      },
      '/media': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
