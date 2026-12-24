import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
const config = {
  host: '127.0.0.1',
  headers: {
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
  },
  strictPort: true,
}
export default defineConfig({
  plugins: [react()],
  server: {
    ...config,
    fs: { allow: ['.', '../content', '../assets/textures'] },
  },
  preview: config,
})
