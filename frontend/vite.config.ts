import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Connect } from 'vite'

const pageTurn = readFileSync(new URL('./reference/expedition-home/page-turn.css', import.meta.url), 'utf8')
const registryEntry: Connect.NextHandleFunction = (req,_res,next) => {
  if (/^\/registry\/?(?:\?|$)/.test(req.url ?? '')) req.url = '/reference/registry/index.html'
  next()
}

export default defineConfig({
  plugins: [react(), {
    name: 'journal-page-turn',
    configureServer(server) { server.middlewares.use(registryEntry) },
    configurePreviewServer(server) { server.middlewares.use(registryEntry) },
    generateBundle() {
      for (const [fileName,relative] of [['FOLDER-NOTICE.txt','field-registry/FOLDER-NOTICE.txt'],['GEOGRAPHY-NOTICES.txt','mining-atlas/GEOGRAPHY-NOTICES.md']]) {
        this.emitFile({type:'asset',fileName,source:readFileSync(new URL('./reference/'+relative,import.meta.url),'utf8')})
      }
    },
    transformIndexHtml() {
      return [{ tag: 'style', children: pageTurn, injectTo: 'head-prepend' }]
    },
  }],
  build: {rollupOptions:{input:['frontend/index.html','frontend/reference/evidence-lens/index.html','frontend/reference/registry/index.html'].map(p=>fileURLToPath(new URL('../'+p,import.meta.url)))}},
  server: {
    // Worktrees can share npm packages through a Windows junction. Vite must serve the actual font files.
    fs:{allow:[fileURLToPath(new URL('../',import.meta.url)),
      fileURLToPath(new URL('./files/',import.meta.resolve('@fontsource-variable/newsreader')))]},
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
})
