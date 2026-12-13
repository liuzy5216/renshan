import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const htmlContent = readFileSync(join(__dirname, 'index.html'), 'utf-8')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
}

const app = new Hono()

app.get('/assets/mountain.png', () => new Response(readFileSync(join(__dirname, 'assets/mountain.png')), { headers: { 'Content-Type': MIME['.png'] } }))

app.get('/health', (c) => c.text('OK'))

app.get('/css/:file', (c) => {
  const f = c.req.param('file')
  const p = join(__dirname, 'css', f)
  if (existsSync(p)) {
    return c.body(readFileSync(p), 200, { 'Content-Type': 'text/css; charset=utf-8' })
  }
  return c.text('Not found', 404)
})

app.get('/js/:file', (c) => {
  const f = c.req.param('file')
  const p = join(__dirname, 'js', f)
  if (existsSync(p)) {
    return c.body(readFileSync(p), 200, { 'Content-Type': 'application/javascript; charset=utf-8' })
  }
  return c.text('Not found', 404)
})

app.get('/', (c) => c.html(htmlContent))
app.get('*', (c) => c.html(htmlContent))

const port = Number(process.env.PORT) || 3000
console.log(`Server running on port ${port}`)

serve({
  fetch: app.fetch,
  port
})
