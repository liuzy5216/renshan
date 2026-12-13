import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const htmlContent = readFileSync(join(__dirname, 'index.html'), 'utf-8')

const app = new Hono()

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