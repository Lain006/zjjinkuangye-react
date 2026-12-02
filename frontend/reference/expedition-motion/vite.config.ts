import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const local = (name: string) => fileURLToPath(new URL(name, import.meta.url))
const pageTurn = readFileSync(local('../expedition-home/page-turn.css'), 'utf8')
const proxy = { '/api': 'http://127.0.0.1:3051' }

export default defineConfig({
  root: local('../../'),
  plugins: [
    react(),
    {
      name: 'study-document-transition',
      transformIndexHtml(_html, context) {
        if (!['/index.html', '/reference/expedition-motion/index.html'].includes(context.path)) return
        return [{ tag: 'style', children: pageTurn, injectTo: 'head-prepend' }]
      },
    },
  ],
  build: {
    outDir: local('../../../.local/expedition-motion'),
    emptyOutDir: true,
    rollupOptions: { input: [local('../../index.html'), local('./index.html')] },
  },
  server: { host: '127.0.0.1', port: 5230, strictPort: true, proxy },
  preview: { host: '127.0.0.1', port: 5231, strictPort: true, proxy },
})
