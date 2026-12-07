/* Local test server (development only, not part of the site). Serves the project folder and applies the Content-Security-Policy from _headers,
   so a blocked load shows up while testing. Usage: node tools/serve.js [port]   (default 8123) */
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const types = { '.js': 'application/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.md': 'text/markdown', '.webmanifest': 'application/manifest+json' };
http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  let p = path.join(root, u);
  if (!p.startsWith(root)) { r.statusCode = 403; r.end(); return; }
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { r.statusCode = 404; r.end('not found'); return; }
  r.setHeader('Content-Type', types[path.extname(p)] || 'application/octet-stream');
  if (path.extname(p) === '.html') { const m = fs.readFileSync(path.join(root, '_headers'), 'utf8').match(/Content-Security-Policy: (.*)/); if (m) r.setHeader('Content-Security-Policy', m[1].trim()); }
  r.end(fs.readFileSync(p));
}).listen(+process.argv[2] || 8123, () => console.log('up'));
