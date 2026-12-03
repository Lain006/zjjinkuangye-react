import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const local = (file: string) => fileURLToPath(new URL(file, import.meta.url))
const proxy = { '/api': process.env.VITE_API_PROXY_TARGET ?? 'http://127.0.0.1:3051' }
const pageTurn = readFileSync(local('../expedition-home/page-turn.css'), 'utf8')
export default defineConfig({
  root: local('../../'),
  define: { 'import.meta.env.VITE_JOURNAL_HOME': JSON.stringify('true') },
  plugins: [react(), {
    name: 'journal-page-turn',
    transformIndexHtml(_html, context) {
      if (['/index.html', '/reference/expedition-journal/index.html'].includes(context.path))
        return [{ tag: 'style', children: pageTurn, injectTo: 'head-prepend' }]
    },
  }],
  build: { outDir: local('../../../.local/expedition-journal'), emptyOutDir: true,
    rollupOptions: { input: [local('../../index.html'), local('./index.html')] } },
  server: { host: '127.0.0.1', port: 5232, strictPort: true, proxy },
  preview: { host: '127.0.0.1', port: 5233, strictPort: true, proxy },
})
