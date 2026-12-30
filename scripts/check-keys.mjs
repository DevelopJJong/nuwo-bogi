// 커밋 전 검사. 저장소에 올라갈 파일과 커밋 기록에 키가 있는지 본다. 키 값은 출력하지 않는다.
//   npm run check:keys
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
const env = existsSync('.env.local') ? readFileSync('.env.local', 'utf8') : '';
const values = [...env.matchAll(/^([A-Z0-9_]+)=(.*)$/gm)].map(([, name, v]) => [name, v.trim().replace(/^["']|["']$/g, '')]).filter(([, v]) => v.length >= 12);
const needles = values.flatMap(([name, v]) => [...new Set([v, encodeURIComponent(v)])].map((n) => [name, n]));
const bad = [];
const scan = (where, text) => {
  for (const [name, n] of needles) if (text.includes(n)) bad.push(`${where}: ${name} 값이 들어 있음`);
  if (/grk_[A-Za-z0-9_-]{20,}/.test(text)) bad.push(`${where}: GenRank 키 모양의 글자`);
};

const files = git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(Boolean);
for (const f of files) if (existsSync(f)) scan(f, readFileSync(f, 'latin1'));
for (const f of files) if (/(^|\/)\.env(\.|$)/.test(f) && !f.endsWith('.env.example')) bad.push(`${f}: 올라가면 안 되는 파일`);
for (const f of files) if (f.startsWith('data/raw/')) bad.push(`${f}: 답변 원문은 올리지 않는다`);

const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
for (const dir of ['out', '.next/static']) if (existsSync(dir)) for (const f of walk(dir)) scan(f, readFileSync(f, 'latin1'));

let commits = 0;
try { commits = Number(git('rev-list', '--all', '--count')); } catch { /* 아직 커밋이 없다 */ }
if (commits) scan('커밋 기록', git('log', '--all', '-p', '--no-color'));

console.log(`파일 ${files.length}개, 커밋 ${commits}개, 찾은 키 이름 ${values.map(([n]) => n).join(', ') || '없음'}`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('키가 드러난 곳이 없어요.');
