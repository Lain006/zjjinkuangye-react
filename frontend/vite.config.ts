import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const pageTurn = readFileSync(new URL('./reference/expedition-home/page-turn.css', import.meta.url), 'utf8')

export default defineConfig({
  plugins: [react(), {
    name: 'journal-page-turn',
    transformIndexHtml() {
      return [{ tag: 'style', children: pageTurn, injectTo: 'head-prepend' }]
    },
  }],
  build: {rollupOptions:{input:['frontend/index.html','frontend/reference/evidence-lens/index.html'].map(p=>fileURLToPath(new URL('../'+p,import.meta.url)))}},
  server: {
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
})
