import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const source = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))
const samples = ['print', 'pigment', 'flight']

export default defineConfig({
  root: source('../../'),
  base: './',
  publicDir: source('./notices'),
  plugins: [react()],
  build: {
    outDir: source('../../../.local/station-02-terrain'),
    emptyOutDir: false,
    license: { fileName: 'THIRD-PARTY-LICENSES.md' },
    rollupOptions: {
      input: Object.fromEntries(samples.map(name => [name, source(`./${name}.html`)])),
    },
  },
})
