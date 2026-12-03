import { randomBytes, timingSafeEqual } from 'node:crypto'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { preview } from 'vite'
import { exerciseInput, openDatabases, readDossiers, readExercise, saveExercise, setupExerciseDatabase } from './data.mjs'

const host = '127.0.0.1'
const origin = 'http://127.0.0.1:5290'
const prefix = '/api/registry-a1'
const configFile = fileURLToPath(new URL('../../frontend/reference/field-registry/vite.config.ts',import.meta.url))
const dist = fileURLToPath(new URL('../../.local/registry-a1-build/',import.meta.url))
// A new in-memory value for each run. Only the server-side preview proxy receives it.
const bridge = randomBytes(32).toString('hex')
const api = express()
api.disable('x-powered-by')
api.use((_req,res,next) => {
  res.set({'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'})
  next()
})
api.use((req,res,next) => {
  const supplied = Buffer.from(req.get('X-Registry-Bridge') || '')
  const local = req.socket.remoteAddress === host && req.get('host') === '127.0.0.1:5290'
  const client = req.get('X-Registry-Preview') === 'A1'
  const browser = (!req.get('Sec-Fetch-Site') || req.get('Sec-Fetch-Site')==='same-origin') &&
    (!req.get('Origin') || req.get('Origin')===origin)
  if (!local || !client || !browser || (req.method !== 'GET' && req.get('Origin') !== origin) ||
      supplied.length !== bridge.length || !timingSafeEqual(supplied,Buffer.from(bridge))) {
    res.status(403).json({error:'请从本机编目室预览进入。'})
    return
  }
  next()
})
const {catalogue,qa} = openDatabases()
api.get(prefix+'/dossiers', async (_req,res) => {
  const [records,exercise] = await Promise.all([readDossiers(catalogue),readExercise(qa)])
  res.json({records,exercise})
})
api.post(prefix+'/exercise', express.json({limit:'4kb'}), async (req,res) => {
  const parsed = exerciseInput.safeParse(req.body)
  if (!parsed.success) { res.status(400).json({error:'测试签输入无效。'}); return }
  const saved = await saveExercise(qa, parsed.data)
  if (!saved) { res.status(409).json({error:'测试签状态或版本已改变，请重新读取。'}); return }
  res.json(saved)
})
api.use((_req,res) => res.status(404).json({error:'未开放此操作。'}))
api.use((error,_req,res,_next) => {
  const status = error.type==='entity.too.large' ? 413 : error.type==='entity.parse.failed' ? 400 : 503
  res.status(status).json({error:status===503?'隔离馆藏或测试库暂时不可用，请重新读取。':'请求正文无效。'})
})

let apiServer, web
async function close() {
  if (web) await web.close()
  if (apiServer?.listening) await new Promise(resolve=>apiServer.close(resolve))
  await Promise.all([catalogue.end(),qa.end()])
}
try {
  if (process.env.NODE_ENV === 'production') throw new Error('该工具只供本机艺术验收。')
  await setupExerciseDatabase()
  await Promise.all([readDossiers(catalogue), readExercise(qa)])
  apiServer = api.listen(5291,host)
  await once(apiServer,'listening')
  web = await preview({configFile,build:{outDir:dist},preview:{host,port:5290,strictPort:true,cors:false,
    headers:{'X-Frame-Options':'DENY','Referrer-Policy':'same-origin'},
    proxy:{'^/api/registry-a1(?:/|$)':{target:'http://127.0.0.1:5291',changeOrigin:false,
      configure(proxy) { proxy.on('proxyReq', req=>req.setHeader('X-Registry-Bridge',bridge)) }}}}})
  console.log('A1 本机编目室已启动。请从 127.0.0.1:5290 的独立页面进入。')
  for (const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>void close())
} catch(error) {
  // Server errors can contain configuration details. Only print a stable diagnostic class.
  console.error('A1 预览未能启动。请检查隔离库、授权清单、构建目录和端口。', error.code || error.name)
  await close()
  process.exitCode = 1
}
