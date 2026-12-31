// 빌드한 화면 점검. 모든 페이지에 제목, 설명, 공유 그림, 출처, 본문이 있고 안쪽 링크가 끊기지 않았는지 본다.
//   npm run build && npm run check:pages
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

// 길이는 알리기만 한다. 새 주에 이름이 긴 제품이 들어와도 자동 갱신이 멈추지 않게
const note = (f, m) => console.log(`알림 ${f}: ${m}`);
const OUT = 'out', bad = [], say = (p, why) => bad.push(`${p}: ${why}`);
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = new Set(walk(OUT).map((f) => `/${relative(OUT, f).split(sep).join('/').normalize('NFC')}`));
const un = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<');
const has = (path) => { const p = decodeURIComponent(path).normalize('NFC').replace(/(.)\/$/, '$1'); return p === '/' ? files.has('/index.html') : files.has(p) || files.has(`${p}.html`); };

const pages = [...files].filter((f) => f.endsWith('.html') && !/^\/(404|_not-found)/.test(f));
const ids = new Map(), titles = new Map(), texts = new Map(), links = [];
for (const f of pages) {
  const html = readFileSync(join(OUT, f), 'utf8'), pick = (re) => un(html.match(re)?.[1] ?? '');
  const title = pick(/<title>([^<]*)<\/title>/), text = pick(/<meta name="description" content="([^"]*)"/), image = pick(/<meta property="og:image" content="([^"]*)"/);
  const body = html.slice(html.indexOf('<body')).replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  if (!title) say(f, '제목이 없음'); else if (titles.has(title)) say(f, `제목이 ${titles.get(title)}와 같음`); else titles.set(title, f);
  if (text.length < 40) say(f, '설명이 짧음'); else if (texts.has(text)) say(f, `설명이 ${texts.get(text)}와 같음`); else texts.set(text, f);
  if (title.length > 40) note(f, `제목이 40자를 넘음 ${title.length}`);
  if (text.length > 100) note(f, `설명이 김 ${text.length}`);
  if (!image || !has(new URL(image).pathname)) say(f, `공유 그림이 없음 ${image}`);
  if (/noindex/.test(html)) say(f, 'noindex가 있음');
  if (!html.includes('출처:') || !html.includes('https://www.genrank.com/')) say(f, '출처나 GenRank 링크가 없음');
  if (!/<h1[ >]/.test(html)) say(f, 'h1이 없음');
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>')).replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (main.length < 1000) note(f, `본문이 짧음 ${main.length}`);
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  if (!ld.length) say(f, '구조화 데이터가 없음');
  if (/<svg(?![^>]*(aria-hidden|aria-label))/.test(html)) say(f, '설명 없는 그림이 있음');
  if (/undefined|NaN|\[object|null건|null㎡/.test(body)) say(f, `이상한 글자: ${body.match(/.{20}(undefined|NaN|\[object|null건|null㎡).{10}/)?.[0]}`);
  if (/[·—]/.test(body.replace(/“[^”]*”/g, ''))) say(f, `가운데 점이나 긴 대시: ${body.match(/.{15}[·—].{15}/)?.[0]}`);
  ids.set(f, new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => un(m[1]))));
  for (const [, href] of html.matchAll(/<a [^>]*?href="([^"]*)"/g)) links.push([f, un(href)]);
}
for (const [f, href] of links) {
  if (/^https:\/\//.test(href)) continue;
  if (!/^[/#]/.test(href)) { say(f, `이상한 링크 ${href}`); continue; }
  const [path, hash] = href.split('#'), to = path || f.replace(/\.html$/, '').replace(/^\/index$/, '/');
  if (!has(to)) { say(f, `끊긴 링크 ${href}`); continue; }
  const file = to === '/' ? '/index.html' : `${decodeURIComponent(to).normalize('NFC')}.html`;
  if (hash && !hash.includes('=') && !ids.get(file)?.has(decodeURIComponent(hash))) say(f, `없는 자리 ${href}`);
}
const map = readFileSync(join(OUT, 'sitemap.xml'), 'utf8'), locs = [...map.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => new URL(un(m[1])).pathname);
for (const l of locs) if (!has(l)) say('sitemap.xml', `없는 주소 ${l}`);
for (const f of pages) { const p = f.replace(/\.html$/, '').replace(/^\/index$/, '/'); if (!locs.some((l) => decodeURIComponent(l).normalize('NFC') === p)) say(f, '사이트맵에 없음'); }
if (!existsSync(join(OUT, 'robots.txt')) || /Disallow: \/\s/.test(readFileSync(join(OUT, 'robots.txt'), 'utf8'))) say('robots.txt', '막고 있거나 없음');

for (const f of ['llms.txt', 'manifest.webmanifest', 'favicon.ico', 'apple-icon.png']) if (!existsSync(join(OUT, f))) say(f, '없음');

console.log(`페이지 ${pages.length}개, 링크 ${links.length}개, 사이트맵 주소 ${locs.length}개`);
if (bad.length) { console.error(`${bad.length}가지가 걸렸어요.\n${bad.slice(0, 40).join('\n')}`); process.exit(1); }
console.log('걸린 것이 없어요.');
