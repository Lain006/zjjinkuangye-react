import type { PreviewServer, Plugin, ViteDevServer } from 'vite'

const statusPath = '/reference/evidence-lens/api/model-status'
const localHost = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i
const localPeers = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

function serveModelStatus(server: ViteDevServer | PreviewServer): void {
  server.middlewares.use((request, response, next) => {
    if (request.url?.split('?', 1)[0] !== statusPath) return next()

    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('Content-Type', 'application/json; charset=utf-8')
    response.setHeader('X-Content-Type-Options', 'nosniff')
    const host = request.headers.host ?? ''
    const origin = request.headers.origin
    if (!localPeers.has(request.socket.remoteAddress ?? '') || !localHost.test(host)
      || (origin !== undefined && origin !== `http://${host}` && origin !== `https://${host}`)) {
      response.statusCode = 403
      response.end(JSON.stringify({ error: 'loopback-only' }))
      return
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.statusCode = 405
      response.setHeader('Allow', 'GET, HEAD')
      response.end(JSON.stringify({ error: 'method-not-allowed' }))
      return
    }

    // A key alone cannot establish the billing tier, so either state uses the local catalogue.
    const keyPresent = Boolean(process.env.GEMINI_API_KEY)
    const status = {
      mode: 'evidence-only',
      model: 'gemini-3.1-flash-lite',
      reason: keyPresent ? 'unverified-free-project' : 'missing-key',
      generated: false,
    }
    response.end(request.method === 'HEAD' ? undefined : JSON.stringify(status))
  })
}

export function evidenceLensModel(): Plugin {
  return {
    name: 'evidence-lens-model-status',
    configureServer: serveModelStatus,
    configurePreviewServer: serveModelStatus,
  }
}
