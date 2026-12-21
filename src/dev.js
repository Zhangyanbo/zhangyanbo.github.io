import { createServer } from 'node:http'
import { readFile, watch } from 'node:fs'
import { resolve, extname, sep } from 'node:path'
import { execFileSync } from 'node:child_process'

const base = resolve('.preview')
const port = Number(process.env.PORT || 1313)
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  svg: 'image/svg+xml',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  woff2: 'font/woff2',
  xml: 'application/xml',
  pdf: 'application/pdf',
  gif: 'image/gif',
  txt: 'text/plain',
}
// Only the local HTTP response gets the reload script. Both build folders
// contain the same static files, with no development code in Pages.
const clients = new Set()
let revision
function build() {
  execFileSync(process.execPath, ['src/build.js', '--preview'], { stdio: 'inherit' })
  revision = Date.now()
  for (const client of clients) client.write(`data: ${revision}\n\n`)
}
function preview(html, version) {
  return html.replace(
    '</body>',
    `<script>
    const builds = new EventSource('/__preview')
    builds.onmessage = event => {
      if (event.data !== '${version}') {
        builds.close()
        location.reload()
      }
    }
  </script></body>`,
  )
}
build()
let timer
for (const dir of ['src', 'static', 'content'])
  watch(dir, { recursive: true }, () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      try {
        build()
      } catch {
        console.error('Build failed. Waiting for changes.')
      }
    }, 120)
  })

createServer((req, res) => {
  let path
  try {
    path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  } catch {
    return res.writeHead(400).end()
  }
  if (path === '/__preview') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' })
    clients.add(res)
    res.on('close', () => clients.delete(res))
    return res.write(`data: ${revision}\n\n`)
  }
  if (!extname(path) && !path.endsWith('/')) {
    return res.writeHead(302, { Location: encodeURI(path + '/') }).end()
  }
  const file = resolve(base, '.' + path + (path.endsWith('/') ? 'index.html' : ''))
  if (!file.startsWith(base + sep)) return res.writeHead(403).end()
  const version = revision
  readFile(file, (err, data) => {
    if (err)
      return readFile(base + '/404.html', (_, page) =>
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(page),
      )
    res.writeHead(200, {
      'Content-Type': types[extname(file).slice(1)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    })
    res.end(file.endsWith('.html') ? preview(data.toString(), version) : data)
  })
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/'))
