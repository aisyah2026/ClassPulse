import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// host: true so students on the same Wi-Fi can reach the dev server from phones.
// /api is proxied to the Java backend so the frontend can use same-origin
// requests (API_BASE = window.location.origin + '/api') — this works both on
// localhost and on phones that open the app through this dev server.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
