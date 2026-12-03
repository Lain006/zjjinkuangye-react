import { fileURLToPath } from 'node:url'
import { realpathSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type ProxyOptions } from 'vite'
const fromHere = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const atlas = 'http://127.0.0.1:5284'
const proxy:Record<string,string|ProxyOptions> = {
  '/api/v1': {
    target:atlas,
    configure(server) {
      server.on('proxyReq',(outgoing,req)=>{
        const host=req.headers.host??''
        if (/^127\.0\.0\.1:(5272|5273)$/.test(host) && req.headers.origin==='http://'+host)
          outgoing.setHeader('Origin',atlas)
      })
    },
  },
  '^/(?:$|documents|research|map|analytics|assets/)':atlas,
}
export default defineConfig({
  envDir: false,
  root: fromHere('../..'),
  cacheDir: fromHere('../../../.local/e2r-cache'),
  plugins: [react()],
  build: {
    assetsDir:'lens-assets',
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
