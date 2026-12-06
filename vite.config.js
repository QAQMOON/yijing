import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(payload))
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

function proxyHeaders(req) {
  const blocked = new Set(['host', 'connection', 'content-length', 'accept-encoding'])
  return Object.entries(req.headers).reduce((headers, [key, value]) => {
    if (!blocked.has(key.toLowerCase()) && value) headers[key] = value
    return headers
  }, {
    'x-yijie-local-proxy': 'vite',
  })
}

async function proxyToUpstream(req, res, pathname, target) {
  const body = ['GET', 'HEAD'].includes(req.method || '')
    ? undefined
    : await readRequestBody(req)
  const response = await fetch(new URL(pathname, target), {
    method: req.method,
    headers: proxyHeaders(req),
    body,
  })

  res.statusCode = response.status
  response.headers.forEach((value, key) => {
    if (!['content-encoding', 'transfer-encoding'].includes(key.toLowerCase())) {
      res.setHeader(key, value)
    }
  })
  res.end(Buffer.from(await response.arrayBuffer()))
}

export function localApiPlugin({ proxyTarget = '', deepseekApiKey = process.env.DEEPSEEK_API_KEY } = {}) {
  const configuredTarget = String(proxyTarget || '').trim()
  let upstream = ''

  if (configuredTarget) {
    const targetUrl = new URL(configuredTarget)
    if (!['http:', 'https:'].includes(targetUrl.protocol) || targetUrl.username || targetUrl.href.includes('@')) {
      throw new Error('YIJIE_DEV_API_PROXY_TARGET must be an http(s) origin without credentials')
    }
    upstream = targetUrl.origin
  }

  return {
    name: 'local-api',
    async configureServer(server) {
      // Import after the dev config loads .env so module-level limits use it too.
      const [liuyao, deepseek, account, reports] = await Promise.all([
        import('./api/liuyao-reading.js'),
        import('./api/deepseek-reading.js'),
        import('./api/account.js'),
        import('./api/reports.js'),
      ])
      const liuyaoReadingHandler = liuyao.default
      const deepseekReadingHandler = deepseek.default
      const accountHandler = account.default
      const reportsHandler = reports.default
      if (upstream) {
        console.warn(`[local-api] Explicit upstream proxy enabled for /api/metaphysics and /api/deepseek-reading -> ${upstream}`)
      }

      server.middlewares.use(async (req, res, next) => {
        const pathname = new URL(req.url || '/', 'http://localhost').pathname
        if (!['/api/liuyao-reading', '/api/deepseek-reading', '/api/metaphysics', '/api/account', '/api/reports'].includes(pathname)) {
          next()
          return
        }

        try {
          if (pathname === '/api/liuyao-reading') {
            await liuyaoReadingHandler(req, res)
            return
          }

          if (pathname === '/api/metaphysics') {
            if (!upstream) {
              sendJson(res, 503, {
                error: {
                  code: 'local_api_unavailable',
                  message: '本地未启用出生地校时上游服务。需要联网校时时，请显式设置 YIJIE_DEV_API_PROXY_TARGET。',
                },
              })
              return
            }
            await proxyToUpstream(req, res, pathname, upstream)
            return
          }

          if (pathname === '/api/account') {
            await accountHandler(req, res)
            return
          }

          if (pathname === '/api/reports') {
            await reportsHandler(req, res)
            return
          }

          if (deepseekApiKey) {
            await deepseekReadingHandler(req, res)
            return
          }

          if (!upstream) {
            sendJson(res, 503, {
              error: {
                code: 'local_api_unavailable',
                message: '本地未配置 DeepSeek API Key，AI 请求未发送。请配置服务端密钥，或显式设置 YIJIE_DEV_API_PROXY_TARGET。',
              },
            })
            return
          }

          await proxyToUpstream(req, res, pathname, upstream)
        } catch (error) {
          console.error('[local-api]', error)
          sendJson(res, 502, {
            error: {
              code: 'local_api_error',
              message: '本地 API 或显式配置的上游请求失败，请检查本地服务和网络。',
            },
          })
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (command === 'serve') {
    // Vite exposes VITE_* to the browser, but API handlers read process.env.
    // Copy only known server settings; shell variables keep their precedence.
    for (const key of [
      'DEEPSEEK_API_KEY', 'DEEPSEEK_MODEL',
      'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'VITE_SUPABASE_URL',
      'AI_RATE_LIMIT_WINDOW_MS', 'AI_RATE_LIMIT_MAX', 'AI_DAILY_LIMIT_MAX',
    ]) {
      if (process.env[key] === undefined && env[key] !== undefined) {
        process.env[key] = env[key]
      }
    }
  }
  return {
    plugins: [react(), localApiPlugin({
      proxyTarget: env.YIJIE_DEV_API_PROXY_TARGET,
      deepseekApiKey: env.DEEPSEEK_API_KEY,
    })],
  }
})
