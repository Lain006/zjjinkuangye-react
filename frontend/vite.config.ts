import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const pageTurn = readFileSync(new URL('./reference/expedition-home/page-turn.css', import.meta.url), 'utf8')

export default defineConfig({
  plugins: [react(), {
    name: 'journal-page-turn',
    generateBundle() {
      for (const [fileName,relative] of [['FOLDER-NOTICE.txt','field-registry/FOLDER-NOTICE.txt'],['GEOGRAPHY-NOTICES.txt','mining-atlas/GEOGRAPHY-NOTICES.md']]) {
        this.emitFile({type:'asset',fileName,source:readFileSync(new URL('./reference/'+relative,import.meta.url),'utf8')})
      }
    },
    transformIndexHtml(_html,context) {
      if (context.path.includes('/reference/registry/')) return
      return [{ tag: 'style', children: pageTurn, injectTo: 'head-prepend' }]
    },
  }],
  build: {rollupOptions:{input:['frontend/index.html','frontend/reference/evidence-lens/index.html','frontend/reference/registry/index.html'].map(p=>fileURLToPath(new URL('../'+p,import.meta.url)))}},
  server: {
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
})
