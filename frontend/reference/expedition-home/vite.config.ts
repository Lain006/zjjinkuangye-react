import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const localPath = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))
const proxy = { '/api': { target: 'http://127.0.0.1:3051', changeOrigin: true } }
const pageTurn = readFileSync(localPath('./page-turn.css'), 'utf8')

// Build the preview alongside the original entries in an isolated output directory.
// This keeps native navigation and browser history on the same origin.
export default defineConfig({
  root: localPath('../../'),
  plugins: [
    react(),
    {
      name: 'expedition-preview-page-turn',
      // Both documents must opt in. Only this experimental server/build adds the style.
      transformIndexHtml(_html, context) {
        if (!['/index.html', '/reference/expedition-home/index.html'].includes(context.path)) return
        return [{ tag: 'style', children: pageTurn, injectTo: 'head-prepend' }]
      },
    },
  ],
  build: {
    outDir: localPath('../../../.local/expedition-home'),
    emptyOutDir: true,
    rollupOptions: {
      input: [localPath('../../index.html'), localPath('./index.html')],
    },
  },
  server: { host: '127.0.0.1', port: 5228, strictPort: true, proxy },
  preview: { host: '127.0.0.1', port: 5229, strictPort: true, proxy },
})
