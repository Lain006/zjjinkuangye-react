import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const here=(path:string)=>fileURLToPath(new URL(path,import.meta.url))

export default defineConfig({
  root:here('../../'),
  base:'./',
  publicDir:here('../terrain/notices'),
  plugins:[react()],
  define:{'import.meta.env.VITE_ATLAS_STANDALONE':JSON.stringify(true)},
  build:{
    outDir:here('../../../.local/global-mining-atlas'),
    emptyOutDir:false,
    license:{fileName:'THIRD-PARTY-LICENSES.md'},
    rollupOptions:{input:here('./index.html')},
  },
  server:{
    proxy:{
      '/api':{target:process.env.VITE_API_PROXY_TARGET??'http://127.0.0.1:3051',changeOrigin:true},
    },
  },
})
