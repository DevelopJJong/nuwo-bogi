// 빌드한 화면을 배포한 곳처럼 연다. /region/x 를 out/region/x.html 로 보여 준다.
//   npm run preview        http://localhost:3211
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const OUT = fileURLToPath(new URL('../out', import.meta.url)), PORT = Number(process.argv[2] ?? 3211);
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
const file = (p) => stat(p).then((s) => s.isFile(), () => false);

createServer(async (req, res) => {
  let path;
  try { path = normalize(join(OUT, decodeURIComponent(new URL(req.url, 'http://x').pathname))); } catch { path = join(OUT, '404'); }
  if (path !== OUT && !path.startsWith(OUT + sep)) path = join(OUT, '404');
  const tries = [path, `${path.replace(/[\\/]+$/, '')}.html`, join(path, 'index.html')];
  let hit = null;
  for (const t of tries) if (await file(t)) { hit = t; break; }
  const body = await readFile(hit ?? join(OUT, '404.html')).catch(() => '먼저 npm run build를 실행하세요.');
  const type = TYPE[hit ? extname(hit) : '.html'] ?? 'application/octet-stream';
  // 배포하는 곳처럼 글은 압축해서 보낸다. 속도를 잴 때 값이 부풀지 않는다.
  const zip = /text|javascript|json|xml/.test(type) && /gzip/.test(req.headers['accept-encoding'] ?? '');
  res.writeHead(hit ? 200 : 404, { 'content-type': type, ...(zip && { 'content-encoding': 'gzip' }) });
  res.end(zip ? gzipSync(body) : body);
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
