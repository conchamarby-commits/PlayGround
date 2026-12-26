#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
[[ "$PORT" =~ ^[0-9]+$ ]] && (( PORT > 0 && PORT < 65536 )) || { echo "PORT must be between 1 and 65535." >&2; exit 1; }

run_timed() {
  /usr/bin/time -p "$@"
}

static_dir=""
if [[ -f package.json ]]; then
  if [[ -f package-lock.json ]]; then
    run_timed npm ci --no-audit --no-fund
  else
    run_timed npm install --no-audit --no-fund
  fi
  if node -e "const p=require('./package.json'); process.exit(p.scripts?.build ? 0 : 1)"; then
    run_timed npm run build
  fi
  if [[ -f dist/index.html ]]; then
    static_dir="$PROJECT_DIR/dist"
  elif [[ -f index.html ]]; then
    static_dir="$PROJECT_DIR"
  else
    echo "Build completed, but neither dist/index.html nor index.html exists." >&2
    exit 1
  fi
elif [[ -f index.html ]]; then
  static_dir="$PROJECT_DIR"
else
  static_dir="$PROJECT_DIR/dist"
  run_timed mkdir -p "$static_dir"
  run_timed node --input-type=module - "$static_dir/index.html" <<'NODE'
import { writeFileSync } from 'node:fs'
const destination = process.argv[2]
const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#101117">
  <title>PlayGround · Preview</title>
  <style>
    :root{color-scheme:dark;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;background:#101117;color:#f5f3f8}
    *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 50% 30%,#29213a 0,#17151f 43%,#101117 78%)}
    main{width:min(720px,100%);padding:clamp(28px,7vw,64px);border:1px solid #ffffff20;border-radius:28px;background:#17171ee8;box-shadow:0 28px 100px #0008}
    .eyebrow{font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#b89aff;font-weight:800}h1{font-size:clamp(34px,8vw,64px);line-height:1.04;letter-spacing:-.05em;margin:18px 0}p{line-height:1.7;color:#c5c2ce;margin:0}.status{display:inline-flex;align-items:center;gap:10px;margin-top:30px;padding:10px 14px;border:1px solid #ffffff1a;border-radius:999px;color:#e8e4ef;font-size:13px}.dot{width:8px;height:8px;border-radius:50%;background:#79edbd;box-shadow:0 0 14px #79edbd}
  </style>
</head>
<body><main><div class="eyebrow">PlayGround · Web preview</div><h1>Your preview is ready.</h1><p>The project server is running and serving its static build. Add the application source to replace this setup fallback page.</p><div class="status"><span class="dot"></span>Running on the project server</div></main></body>
</html>`
writeFileSync(destination, html)
NODE
fi

case "$static_dir" in
  "$PROJECT_DIR"|"$PROJECT_DIR"/*) ;;
  *) echo "Static build output must stay inside PROJECT_DIR." >&2; exit 1 ;;
esac
[[ -f "$static_dir/index.html" ]] || { echo "Static directory is missing index.html: $static_dir" >&2; exit 1; }

if [[ -n "${OPENCODE_WEB_DIR:-}" ]]; then
  run_timed mkdir -p "$OPENCODE_WEB_DIR"
  run_timed node - "$PROJECT_DIR" "$static_dir" "$OPENCODE_WEB_DIR/deployment-output.json" <<'NODE'
const fs = require('node:fs')
const path = require('node:path')
const [project, directory, output] = process.argv.slice(2)
fs.writeFileSync(output, JSON.stringify({ project: path.resolve(project), directory: path.resolve(directory) }))
NODE
fi

export PORT PROJECT_DIR STATIC_DIR="$static_dir"
echo "Serving $STATIC_DIR on 0.0.0.0:$PORT"
run_timed node --input-type=module <<'NODE'
import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
const root = resolve(process.env.STATIC_DIR)
const port = Number(process.env.PORT)
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon', '.woff2':'font/woff2' }
const server = createServer((request, response) => {
  let pathname
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname) } catch { response.writeHead(400).end('Bad request'); return }
  let file = resolve(root, `.${pathname}`)
  if (file !== root && !file.startsWith(root + sep)) { response.writeHead(403).end('Forbidden'); return }
  try {
    if (statSync(file).isDirectory()) file = resolve(file, 'index.html')
    response.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' })
    createReadStream(file).on('error', () => { if (!response.headersSent) response.writeHead(404); response.end('Not found') }).pipe(response)
  } catch { response.writeHead(404).end('Not found') }
})
server.listen(port, '0.0.0.0')
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)))
NODE
