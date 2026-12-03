import { fileURLToPath } from 'node:url'
import { realpathSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { evidenceLensModel } from './model'
const fromHere = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const proxy = { '/api/v1': 'http://127.0.0.1:3051' }
export default defineConfig({
  envDir: false,
  root: fromHere('../..'),
  cacheDir: fromHere('../../../.local/e2r-cache'),
  plugins: [react(), evidenceLensModel()],
  build: {
    outDir: fromHere('../../../.local/e2r-build'),
    license: { fileName: 'THIRD-PARTY-LICENSES.md' },
    rollupOptions: { input: fromHere('./index.html') },
  },
  server: {
    host:'127.0.0.1', port:5272, strictPort:true, proxy,
    fs:{ allow:[fromHere('../../..'), realpathSync(fromHere('../../../node_modules/@fontsource-variable/newsreader'))] },
  },
  preview: {host:'127.0.0.1', port:5273, strictPort:true, proxy},
})
