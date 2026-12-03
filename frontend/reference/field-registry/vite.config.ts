import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const fromHere = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

// Only the local registry launcher attaches the protected API to this build.
export default defineConfig({
  root: fromHere('../..'),
  envDir: false,
  appType: 'mpa',
  plugins: [react(), {
    name: 'registry-folder-notice',
    generateBundle() {
      this.emitFile({
        type: 'asset', fileName: 'FOLDER-NOTICE.txt',
        source: readFileSync(fromHere('./FOLDER-NOTICE.txt'), 'utf8'),
      })
      this.emitFile({
        type: 'asset', fileName: 'GEOGRAPHY-NOTICES.txt',
        source: readFileSync(fromHere('../mining-atlas/GEOGRAPHY-NOTICES.md'), 'utf8'),
      })
    },
  }],
  cacheDir: fromHere('../../../.local/registry-a1-cache'),
  build: {
    outDir: fromHere('../../../.local/registry-a1-build'),
    emptyOutDir: true,
    rollupOptions: { input: fromHere('./index.html') },
    license: { fileName: 'THIRD-PARTY-LICENSES.md' },
  },
  preview: { host: '127.0.0.1', port: 5290, strictPort: true },
})
