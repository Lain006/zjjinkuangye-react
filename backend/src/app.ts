import { transaction } from './db.ts'
import { reserveLensCall } from './lensUsage.ts'
import { scopeEvidence, scopedIds } from './lensRetrieval.ts'
import { generate, modelStatus, research } from './lensAgent.ts'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import compression from 'compression'
import express from 'express'
import type { ErrorRequestHandler, Request, RequestHandler, Response } from 'express'
import type { Pool } from 'pg'
import { z } from 'zod'
import { createRateLimit, sessions } from './auth.ts'
import { IncompletePublication, createDocument, getAnalytics, getAtlasGeography, getAtlasRisk, getAtlasRiskRecord, getDocument, importDocuments, listAudit, listDocuments, reviseDocument } from './documents.ts'
import { registryChange, registryMetadata, RegistryValidation, VersionConflict } from './registry.ts'
import { collectDraft, sources } from './intake.ts'
import { adminListQuery, auditQuery, analyticsQuery, documentId, documentInput, documentPatch, listQuery } from './model.ts'
import { resolveTopic, topicOptions } from './topics.ts'
import { getResearchIndex } from './research.ts'

type AppOptions = {
  pool: Pool
  adminPassword: string
  previewSessionSecret?: string
  publicOrigin?: string
  secureCookies?: boolean
  trustProxy?: number
  staticDirectory?: string
  fetchArticle?: typeof fetch
  modelTransport?: typeof fetch
}

class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

const notFound = () => new ApiError(404, 'NOT_FOUND', '未找到该资源。')
const unauthenticated = () => new ApiError(401, 'UNAUTHENTICATED', '请先登录管理员。')
const loginInput = z.strictObject({ password: z.string().min(1).max(256) })
function expectedRevision(request: Request) {
  const match = request.get('If-Match')
  if (match === undefined) throw new ApiError(428,'VERSION_REQUIRED','请重新读取文献版次后提交。')
  return z.string().regex(/^"[1-9][0-9]{0,9}"$/)
    .transform(value => Number(value.slice(1,-1))).parse(match)
}
const intakeInput = z.strictObject({ sourceId: z.string().min(1).max(100) })

function sameOrigin(request: Request, configuredOrigin: string | undefined, secure: boolean) {
  if (request.get('sec-fetch-site') === 'cross-site') return false
  const origin = request.get('origin')
  if (!origin) return true
  if (configuredOrigin) return origin === configuredOrigin
  if (origin === `${secure ? 'https' : request.protocol}://${request.get('host')}`) return true
  // Vite uses a second port on loopback during local development.
  return !secure && /^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(origin)
    && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(request.get('host') ?? '')
}

export function createApp(options: AppOptions) {
  const { pool, staticDirectory } = options
  const secure = options.secureCookies ?? false
  const configuredOrigin = options.publicOrigin ? new URL(options.publicOrigin).origin : undefined
  const app = express()
  const auth = sessions(pool, options.adminPassword, secure, options.previewSessionSecret)
  const loginAllowed = createRateLimit(10, 15 * 60_000)
  const collectionAllowed = createRateLimit(12, 60_000)
  const parseJson = express.json({ limit: '128kb' })
  const api = express.Router()
  const researchAllowed=createRateLimit(20,60_000)
  const admin = express.Router()

  app.disable('x-powered-by')
  if (options.trustProxy) app.set('trust proxy', options.trustProxy)
  app.use((_request, response, next) => {
    response.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    })
    next()
  })

  api.use((_request, response, next) => {
    response.set({ 'Cache-Control': 'no-store', 'X-Request-Id': randomUUID() })
    next()
  })

  api.get('/livez', (_request, response) => response.json({ status: 'ok' }))
  api.get('/health', async (_request, response) => {
    try {
      const result = await pool.query('SELECT 1 FROM schema_migrations WHERE filename = $1', ['008_lens_usage.sql'])
      if (!result.rowCount) throw new Error('No migration has been applied')
      await pool.query('SELECT id FROM lens_calls LIMIT 0')
    } catch {
      throw new ApiError(503, 'SERVICE_UNAVAILABLE', '资料服务正在准备中，请稍后重试。')
    }
    response.json({ status: 'ok' })
  })

  api.get('/documents', async (request, response) => {
    response.json(await listDocuments(pool, listQuery.parse(request.query), 'published'))
  })
  api.get('/documents/:id', async (request, response) => {
    const document = await getDocument(pool, documentId.parse(request.params.id), true)
    if (!document) throw notFound()
    response.json(document)
  })
  api.get('/analytics', async (request, response) => {
    response.json(await getAnalytics(pool, analyticsQuery.parse(request.query)))
  })
  api.get('/lens/status', (_req,res)=>res.json({...modelStatus(),integrated:process.env.LENS_RESEARCH_ACCEPTED!=='0'}))
  api.post('/lens/study', express.json({limit:'4kb'}), async (req,res)=>{
    if (!sameOrigin(req,configuredOrigin,secure)) throw new ApiError(403,'ORIGIN_NOT_ALLOWED','来源不受信任。')
    if (options.previewSessionSecret && !await auth.authenticated(req)) throw unauthenticated()
    const lensScope=z.strictObject({doc:documentId.optional(),term:z.string().min(1).max(160).optional(),pair:z.string().min(1).max(160).optional(),
      passage:z.string().max(180).optional(),revision:z.number().int().positive().optional(),
      context:z.array(z.strictObject({doc:documentId,passage:z.string().max(180),revision:z.number().int().positive()})
        .refine(ref=>ref.passage.startsWith(ref.doc+':p'))).min(1).max(5).optional()})
      .refine(scope=>!scope.passage || (scope.doc && scope.revision && scope.passage.startsWith(scope.doc+':p')))
      .refine(scope=>!scope.context || !scope.doc)
    const {question,scope}=z.strictObject({question:z.string().trim().max(360).transform(q=>q.split('（沿用馆藏线索「')[0].trim()).pipe(z.string().min(1)),consent:z.literal(true),scope:lensScope.default({})}).parse(req.body)
    const state=modelStatus()
    if(state.reason!=='ready') {res.json(state);return}
    if(!researchAllowed(req.ip??'unknown')){res.json({reason:'user-rate'});return}
    const controller=new AbortController()
    res.once('close',()=>controller.abort())
    const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(30000)])
    const data=await research(pool,question,signal,scopedIds(scope)).then(result=>scopeEvidence(result,scope)).catch(()=>null)
    if(!data) {
      if(!res.destroyed)res.json({reason:signal.reason?.name==='TimeoutError'?'timeout':'retrieval-failed'})
      return
    }
    const currentEvidence = (row: Awaited<ReturnType<typeof registryMetadata>>[number]) =>
      row.aiState === 'excerpt-only' && (!secure || !row.authorization?.includesReviewedIndex)
    const meta = await registryMetadata(pool,data.documents.map(doc => doc.id))
    const versions = new Map(meta.filter(row => currentEvidence(row) &&
      data.documents.some(doc => doc.id === row.id && doc.revision === row.revision)).map(row => [row.id,row.revision]))
    const historical = new Set(meta.filter(row => versions.has(row.id) && row.authorization?.includesReviewedIndex).map(row => row.id))
    const ids = [...versions.keys()]
    const stillEligible = (rows: typeof meta) => rows.length === ids.length &&
      rows.every(row => currentEvidence(row) && row.revision === versions.get(row.id))
    // Recheck through dispatch after the independent quota transaction commits.
    const guardedTransport = async (url: string, init: RequestInit) => {
      const {pending} = await transaction(pool, async client => {
        await client.query('SELECT id FROM documents WHERE id=ANY($1) ORDER BY id FOR SHARE',[ids])
        if (!stillEligible(await registryMetadata(client,ids))) return {pending:null}
        signal.throwIfAborted()
        // Attach rejection handling immediately while the row locks are released.
        const pending = (options.modelTransport ?? fetch)(url,init).then(
          response => ({response}), error => ({error}),
        )
        return {pending}
      })
      const outcome = await pending
      if (!outcome) return null
      if ('error' in outcome) throw outcome.error
      return outcome.response
    }
    const result = await generate((client,limit) => reserveLensCall(pool,client,limit),
      data,new Set(ids),req.ip??'unknown',signal,guardedTransport,historical,scope.doc)
    if (res.destroyed) return
    if (result.reason === 'verified' && !stillEligible(await registryMetadata(pool,ids))) {
      res.json({reason:'no-authorized-evidence'})
      return
    }
    res.json(result)
  })
  api.get('/research', async (_request, response) => {
    response.json(await getResearchIndex(pool))
  })
  api.get('/atlas/geography', async (request, response) => {
    response.json(await getAtlasGeography(pool, analyticsQuery.parse(request.query)))
  })
  api.get('/atlas/risk', async (request, response) => {
    response.json(await getAtlasRisk(pool, analyticsQuery.parse(request.query)))
  })
  api.get('/atlas/risk/:id', async (request, response) => {
    const id = documentId.parse(request.params.id)
    if (!await getDocument(pool,id,true)) throw notFound()
    response.json({record:await getAtlasRiskRecord(pool,id)})
  })

  const unsafeMethods = new Set(['POST', 'PATCH', 'PUT', 'DELETE'])
  admin.use((request, _response, next) => {
    if (unsafeMethods.has(request.method) && !sameOrigin(request, configuredOrigin, secure)) {
      throw new ApiError(403, 'ORIGIN_NOT_ALLOWED', '请求来源不受信任。')
    }
    next()
  })

  admin.get('/session', async (request, response) => {
    response.json({ authenticated: await auth.authenticated(request) })
  })
  admin.post('/session', parseJson, async (request, response) => {
    if (!loginAllowed(request.ip ?? 'unknown')) {
      response.set('Retry-After', '900')
      throw new ApiError(429, 'TOO_MANY_ATTEMPTS', '登录尝试过于频繁，请稍后重试。')
    }
    const input = loginInput.parse(request.body)
    if (!auth.passwordMatches(input.password)) throw new ApiError(401, 'UNAUTHENTICATED', '管理员密码有误。')
    response.cookie(auth.cookieName, await auth.open(request), { ...auth.options, maxAge: auth.maxAge })
    response.json({ authenticated: true })
  })
  admin.delete('/session', async (request, response) => {
    await auth.close(request)
    response.clearCookie(auth.cookieName, auth.options).status(204).end()
  })

  const requireAdmin: RequestHandler = async (request, _response, next) => {
    if (!await auth.authenticated(request)) throw unauthenticated()
    next()
  }
  admin.use(requireAdmin)

  admin.get('/topics', (_request, response) => response.json({ items: topicOptions }))
  admin.get('/sources', (_request, response) => {
    response.json({ items: sources.map(({ id, label, url }) => ({ id, label, url })) })
  })
  admin.post('/intake', parseJson, async (request, response) => {
    const { sourceId } = intakeInput.parse(request.body)
    const source = sources.find((item) => item.id === sourceId)
    if (!source) throw notFound()
    if (!collectionAllowed(request.ip ?? 'unknown')) {
      response.set('Retry-After', '60')
      throw new ApiError(429, 'TOO_MANY_ATTEMPTS', '采集请求过于频繁，请稍后重试。')
    }
    try {
      const draft = await collectDraft(source, options.fetchArticle)
      response.json({ ...draft, topic: resolveTopic(draft.category, null) })
    } catch {
      throw new ApiError(502, 'SOURCE_UNAVAILABLE', '来源网站暂时无法采集。可稍后重试，或核对原文后手动录入。')
    }
  })
  admin.get('/documents', async (request, response) => {
    const { registry, ...filters } = request.query
    const query = adminListQuery.parse(filters)
    if (registry !== '1') {
      response.json(await listDocuments(pool,query,query.status))
      return
    }
    const result = await transaction(pool,async client => {
      // The revision on a docket must describe the fields the administrator actually saw.
      await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY')
      const page = await listDocuments(client,query,query.status)
      const meta = new Map((await registryMetadata(client,page.items.map(doc => doc.id))).map(row => [row.id,row]))
      return {...page,items:page.items.map(doc => ({...doc,registry:meta.get(doc.id)}))}
    })
    response.json(result)
  })
  admin.get('/documents/:id', async (request, response) => {
    const document = await getDocument(pool, documentId.parse(request.params.id), false)
    if (!document) throw notFound()
    if (request.query.registry === '1') {
      const [registry] = await registryMetadata(pool,[document.id],true)
      if (registry?.revision !== document.revision) throw new VersionConflict()
      response.json({...document,registry})
    } else response.json(document)
  })
  admin.post('/documents/import', express.json({ limit: '2mb' }), async (request, response) => {
    const input = z.strictObject({ documents: z.array(documentInput).min(1).max(100) }).safeParse(request.body)
    if (!input.success) {
      const [, index, field] = input.error.issues[0]?.path ?? []
      const message = typeof index === 'number'
        ? `第 ${index + 1} 条资料的 ${String(field ?? '记录')} 格式无效，整批未写入。`
        : '每批至少 1 条、最多 100 条资料。'
      throw new ApiError(400, 'INVALID_INPUT', message)
    }
    response.json(await importDocuments(pool, input.data.documents))
  })
  admin.post('/documents', parseJson, async (request, response) => {
    response.status(201).json(await createDocument(pool, documentInput.parse(request.body)))
  })
  admin.patch('/documents/:id', parseJson, async (request, response) => {
    const id = documentId.parse(request.params.id)
    const registry = request.query.registry === '1' ? registryChange.parse(request.body) : undefined
    const fields = registry ? registry.fields : documentPatch.parse(request.body)
    const revision = registry?.revision ?? expectedRevision(request)
    const document = await reviseDocument(pool, id, { action: 'update', fields, registry }, revision)
    if (!document) throw notFound()
    response.json(document)
  })

  for (const action of ['publish', 'withdraw', 'archive'] as const) {
    admin.post(`/documents/:id/${action}`, async (request, response) => {
      const document = await reviseDocument(pool, documentId.parse(request.params.id), { action }, expectedRevision(request))
      if (!document) throw notFound()
      response.json(document)
    })
  }
  admin.get('/audit', async (request, response) => {
    const { page, pageSize } = auditQuery.parse(request.query)
    response.json(await listAudit(pool, page, pageSize))
  })

  api.use('/admin', admin)
  app.use('/api/v1', api)
  app.use('/api', () => { throw notFound() })

  if (staticDirectory) {
    app.use(compression(), express.static(staticDirectory, { index: false }))
    app.get('/copilot',(req,res)=>{
      const params=new URLSearchParams()
      const integrated=process.env.LENS_RESEARCH_ACCEPTED!=='0'
      const keys=['q','term','pair','doc']
      if(integrated)keys.push('a','passage','citation','citationRevision','fromDoc','fromPassage','fromRefs','revision','mine','readDoc','researchReturn')
      for(const key of keys)if(typeof req.query[key]==='string')params.set(key,req.query[key])
      res.redirect(302,(integrated?'/reference/evidence-lens/':'/research')+'?'+params)
    })
    app.get('/admin',(req,res)=>res.redirect(302,'/registry'+req.originalUrl.slice(req.path.length)))
    app.get(['/registry','/reference/registry/'], (_req,res)=>res.sendFile(join(staticDirectory,'reference/registry/index.html')))
    app.get('/reference/evidence-lens/', (_req,res)=>res.sendFile(join(staticDirectory,'reference/evidence-lens/index.html')))
    app.get('/{*path}', (request, response, next) => {
      if (!request.accepts('html') || request.path.split('/').pop()?.includes('.')) return next()
      response.set('Cache-Control', 'no-cache')
      response.sendFile(join(staticDirectory, 'index.html'))
    })
  }

  app.use(() => { throw notFound() })
  app.use(apiErrors)
  return app
}

function reply(response: Response, error: ApiError) {
  response.status(error.status).json({ error: { code: error.code, message: error.message } })
}

const apiErrors: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) return next(error)
  if (error instanceof VersionConflict) return reply(response, new ApiError(409, 'VERSION_CONFLICT', '文献已有新版。请读取新版并核对差异。'))
  if (error instanceof RegistryValidation) return reply(response, new ApiError(400, 'INVALID_INPUT', error.message))
  if (error instanceof IncompletePublication) return reply(response, new ApiError(409, 'INCOMPLETE_PUBLICATION', error.message))
  if (error instanceof ApiError) return reply(response, error)
  if (error instanceof z.ZodError) {
    const field = error.issues[0]?.path.join('.')
    return reply(response, new ApiError(400, 'INVALID_INPUT', field ? `请检查字段 ${field} 的格式。` : '请检查请求参数的格式。'))
  }

  const attributes = typeof error === 'object' && error !== null ? error : {}
  const code: unknown = Reflect.get(attributes, 'code')
  const type: unknown = Reflect.get(attributes, 'type')
  const status: unknown = Reflect.get(attributes, 'status')
  if (type === 'entity.parse.failed') return reply(response, new ApiError(400, 'INVALID_INPUT', '请求不是有效的 JSON。'))
  if (type === 'entity.too.large') return reply(response, new ApiError(413, 'INVALID_INPUT', '请求内容超过大小限制。'))
  if (status === 404) return reply(response, notFound())
  if (code === '23505') return reply(response, new ApiError(409, 'CONFLICT', '已有相同来源链接的资料。请编辑已有记录。'))

  console.error('Request failed.', { requestId: response.get('X-Request-Id'), code: typeof code === 'string' ? code : undefined })
  return reply(response, new ApiError(500, 'INTERNAL_ERROR', '服务暂时无法处理请求，请稍后重试。'))
}
