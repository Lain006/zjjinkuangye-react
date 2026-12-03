import { fileURLToPath } from 'node:url'
import { realpathSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin, type ViteDevServer, type PreviewServer } from 'vite'

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url))
// Formal routes belong to the frozen Atlas Shell on the local research server.
function connect(server: ViteDevServer | PreviewServer) {
  server.middlewares.use((req,res,next)=>{
    if (!/^\/(documents|research|map|analytics)(\/|\?|$)/.test(req.url ?? '')) return next()
    res.writeHead(302,{ Location: 'http://127.0.0.1:3051' + req.url })
    res.end()
  })
}
const notices = 'THIRD-PARTY-LICENSES.md'
const buildDir = local('../../../.local/e2-build')
const atlasShell: Plugin = {
  name: 'e2-local-atlas-shell',
  configurePreviewServer: connect,
  configureServer(server) {
    connect(server)
    // Vite generates its license inventory at build time. Serve the same file
    // in development so the normal SPA fallback cannot substitute an HTML page.
    server.middlewares.use('/' + notices, async (_req, res) => {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8')
      try {
        res.end(await readFile(buildDir + '/' + notices))
      } catch {
        res.statusCode = 404
        res.end('请先构建独立 E2 入口以生成本次依赖许可清单。')
      }
    })
  },
}
export default defineConfig({
  root: local('../../'),
  cacheDir: local('../../../.local/e2-vite-cache'),
  plugins: [react(),atlasShell],
  build: {
    outDir: buildDir,
    license: { fileName: notices },
    rollupOptions: { input: [local('./index.html'),local('./geography.html')] },
  },
  server: {
    host: '127.0.0.1', port: 5262, strictPort: true,
    fs: {allow: [local('../../../'),realpathSync(local('../../../node_modules/@fontsource-variable/newsreader'))]},
    proxy: { '/api': 'http://127.0.0.1:3051' },
  },
  preview: {host:'127.0.0.1',port:5263,strictPort:true,proxy:{'/api':'http://127.0.0.1:3051'}},
})
