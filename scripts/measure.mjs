// 빌드한 화면을 이 컴퓨터의 Chrome으로 열어 크기를 잰다. 잰 값은 DESIGN.md의 <!-- 잰 값 --> 사이에만 적고, 나머지 글은 건드리지 않는다.
//   npm run build
//   npm run measure            재서 DESIGN.md의 표를 바꾼다
//   npm run measure -- --show  재서 보여 주기만 한다
// Chrome이 다른 곳에 있으면 CHROME 환경 변수에 실행 파일 주소를 넣는다.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 3219, DEBUG = 9339, DOC = 'DESIGN.md', WIDTHS = [320, 390, 820, 1180, 1280];
const PAGES = [
  ['첫 화면', '/'], ['계산 방법', '/how'], ['살림', '/item/bed'], ['제품', null], ['자취 준비', '/ready'],
  ['질문', `/ready/${encodeURIComponent('원룸-행거')}`], ['지역', '/region/seoul-gwanak'],
];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

if (!existsSync('out/index.html')) { console.error('먼저 npm run build를 실행하세요.'); process.exit(1); }
// 제품 주소는 1위가 바뀌면 달라지므로 살림 페이지의 첫 제품 링크를 따라간다.
PAGES[3][1] = readFileSync('out/item/bed.html', 'utf8').match(/href="(\/item\/bed\/[^"#?]+)"/)[1];
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));
if (!chrome) { console.error('Chrome을 찾지 못했어요. CHROME 환경 변수에 실행 파일 주소를 넣어 주세요.'); process.exit(1); }

const profile = mkdtempSync(join(tmpdir(), 'nuwo-measure-'));
const server = spawn(process.execPath, ['scripts/serve.mjs', String(PORT)], { stdio: 'ignore' });
const browser = spawn(chrome, ['--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });

/** 창 하나를 열고, 그 안에서 명령을 보내는 함수를 만든다 */
async function open() {
  let tab;
  for (let i = 0; i < 60 && !tab; i++) { await wait(200); tab = await fetch(`http://127.0.0.1:${DEBUG}/json/new?about:blank`, { method: 'PUT' }).then((r) => r.json()).catch(() => null); }
  const ws = new WebSocket(tab.webSocketDebuggerUrl), asked = new Map();
  await new Promise((r) => { ws.onopen = r; });
  let n = 0;
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { asked.get(m.id)(m); asked.delete(m.id); } };
  const send = (method, params = {}) => new Promise((r) => { asked.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  const run = async (fn, ...args) => {
    const { result, error } = await send('Runtime.evaluate', { expression: `(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true });
    if (error || result.exceptionDetails) throw new Error(error?.message ?? result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  return { send, run };
}
async function visit({ send, run }, path, width, scheme) {
  const touch = width < 1200;
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
  await send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: touch });
  await send('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: 5 });
  await send('Page.navigate', { url: `http://localhost:${PORT}${path}` });
  await wait(path === '/' ? 1800 : 700);
  await run(async () => { await document.fonts.ready; });
}

/** 첫 화면에서 무엇이 위에서 몇 px에 오는지 */
const order = () => {
  const px = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }, q = (s) => document.querySelector(s);
  const all = (s) => { const l = [...document.querySelectorAll(s)].map(px); return [Math.min(...l.map((x) => x[0])), Math.max(...l.map((x) => x[1]))]; };
  const plan = [...document.querySelectorAll('.room svg')].find((e) => e.getBoundingClientRect().width > 250);
  return [
    ['로고, 평과 ㎡, 계산 방법, 밝기', px(q('header'))], ['제목과 설명 두 줄', all('.hero h1, .hero-say p')], ['살림을 놓은 방의 3D 그림', px(q('.hero img'))],
    ['GenRank 출처와 "누워서 둘러보기" 단추', all('.hero-from, .hero-go')], ['좁은 방의 수를 말하는 문장', px(q('.find button'))], ['그 숫자에 쓴 GenRank 질문 링크', px(q('.find .cite'))],
    ['다시 올 때 볼 것 네 칸', px(q('.again'))], ['고른 지역, 보증금, 월세', px(q('.cond'))], ['2D와 3D 고르기', px(q('.modes'))], ['바닥 그림', px(plan)], ['화면 아래에 고정한 메뉴', px(q('.menu'))],
  ];
};

/** 한 쪽의 길이, 넘침, 글자 대비, 글자 크기, 누르는 칸 */
const page = (width) => {
  document.querySelectorAll('details').forEach((e) => { e.open = true; });
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = c; canvas.fillRect(0, 0, 1, 1); const d = canvas.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]));
  const light = (c) => { const [r, g, b] = c.map((x) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const back = (e) => { const stack = []; for (let x = e; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c[3]) stack.push(c); if (c[3] === 1) break; } return stack.reverse().reduce((b, c) => over(c, b), [255, 255, 255]); };
  const shown = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  let low = { v: 99 }, small = { v: 99 };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    const e = t.parentElement, say = t.textContent.trim();
    if (!say || e.closest('script,style,noscript,svg,option') || !shown(e)) continue;
    const box = e.getBoundingClientRect(), s = getComputedStyle(e);
    if (box.width < 2 || box.height < 2 || s.clipPath !== 'none') continue;
    const size = parseFloat(s.fontSize);
    if (size < small.v) small = { v: size, say: say.slice(0, 20) };
    if (e.closest(':disabled')) continue;
    const b = back(e), f = over(rgba(s.color), b), [x, y] = [light(f), light(b)].sort((m, n) => n - m), c = (x + 0.05) / (y + 0.05);
    if (c < low.v) low = { v: c, say: say.slice(0, 20) };
  }
  // 글 안의 링크는 글줄 높이라서 따로 센다. 누르는 칸은 단추, 고르는 칸, 입력 칸, 접는 제목, 체크가 든 줄이다.
  let least = { v: 999 };
  for (const e of document.querySelectorAll('button, select, summary, label:has(input), input:not([type=checkbox]):not([type=radio])')) {
    if (!shown(e) || e.closest('.room svg') || e.closest('.plan')) continue;
    const r = e.getBoundingClientRect();
    if (r.width > 2 && r.height > 2 && r.height < least.v) least = { v: r.height, say: (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 20) };
  }
  // 바탕이나 테두리가 있는 상자에 숫자만 든 것이 셋 이상 나란한 곳
  const boxes = [...document.querySelectorAll('body *')].filter((e) => /grid|flex/.test(getComputedStyle(e).display) && e.children.length >= 3 && [...e.children].every((c) => {
    const s = getComputedStyle(c), said = ((c.querySelector('b, strong') ?? c).innerText ?? '').trim();
    return /^[\d,.]+\s*[%건개곳평㎡]?$/.test(said) && (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.borderTopWidth !== '0px');
  })).length;
  return { boxes, tall: document.documentElement.scrollHeight, wide: document.documentElement.scrollWidth - width, low, small, least };
};
/** 정한 폭보다 글이 얼마나 넓은지. 휴대폰 흉내 화면은 넘치면 창이 따라 넓어져서, 창이 아니라 정한 폭과 견준다 */
const wide = (width) => document.documentElement.scrollWidth - width;

const row = (cells) => `| ${cells.join(' | ')} |`, table = (head, line, rows) => [row(head), row(line), ...rows.map(row)].join('\n');
const one = (n) => String(Math.round(n * 10) / 10);
try {
  const a = await open(), b = await open();
  await Promise.all([a, b].map((t) => t.send('Page.enable')));
  await visit(a, '/', 390, 'light');
  const top = await a.run(order), sizes = [], spill = [];
  // 밝은 화면과 어두운 화면을 창 두 개로 나눠 함께 잰다.
  const both = { light: [], dark: [] };
  await Promise.all([[a, 'light'], [b, 'dark']].map(async ([tab, scheme]) => {
    for (const [, path] of PAGES) { await visit(tab, path, 390, scheme); both[scheme].push(await tab.run(page, 390)); }
    for (const w of WIDTHS) for (const [name, path] of PAGES) { await visit(tab, path, w, scheme); spill.push({ w, name, scheme, over: await tab.run(wide, w) }); }
  }));
  PAGES.forEach(([name], i) => {
    const l = both.light[i], d = both.dark[i];
    sizes.push([name, `${l.tall.toLocaleString('ko')}px`, `${Math.max(l.wide, d.wide)}px`, `${l.low.v.toFixed(2)} ("${l.low.say}")`, `${d.low.v.toFixed(2)} ("${d.low.say}")`, `${one(l.small.v)}px`, `${one(l.least.v)}px${l.least.say ? ` ("${l.least.say}")` : ''}`]);
  });
  const day = new Date().toLocaleDateString('ko', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' });
  const out = `${day}에 \`npm run measure\`로 쟀어요.

**첫 화면에서 위에서부터 보이는 것**

폭 390px, 높이 844px에서 스크롤하지 않은 채예요.

${table(['차례', '보이는 것', '위쪽 끝', '아래쪽 끝'], ['---:', '---', '---:', '---:'], top.map(([name, [y, z]], i) => [i + 1, name, `${y}px`, `${z}px`]))}

**페이지마다**

폭 390px에서 접힌 칸을 모두 펼치고 쟀어요. 대비는 글자색과 바로 뒤 바탕색을 WCAG 식으로 견준 값이고, 그림 안의 글자와 못 누르는 단추는 뺐어요. 누르는 칸은 단추, 고르는 칸, 입력 칸, 접는 제목, 체크하는 줄이에요. 글 속의 링크와 바닥 그림의 살림은 넣지 않았어요.

${table(['페이지', '길이', '가로 넘침', '가장 낮은 대비, 밝은 화면', '가장 낮은 대비, 어두운 화면', '가장 작은 글자', '가장 낮은 누르는 칸'], ['---', '---:', '---:', '---', '---', '---:', '---'], sizes)}

숫자만 든 상자를 셋 이상 늘어놓은 격자는 일곱 쪽을 통틀어 ${both.light.reduce((n, l) => n + l.boxes, 0)}곳이에요.

**폭마다 가로로 넘친 길이**

밝은 화면과 어두운 화면 가운데 큰 값이에요.

${table(['페이지', ...WIDTHS.map((w) => `${w}px`)], ['---', ...WIDTHS.map(() => '---:')], PAGES.map(([name]) => [name, ...WIDTHS.map((w) => `${Math.max(...spill.filter((s) => s.w === w && s.name === name).map((s) => s.over))}px`)]))}`;
  const mark = /(<!-- 잰 값 시작 -->\n)[\s\S]*?(<!-- 잰 값 끝 -->)/, doc = existsSync(DOC) ? readFileSync(DOC, 'utf8').replaceAll('\r\n', '\n') : '';
  if (process.argv.includes('--show') || !mark.test(doc)) console.log(out);
  else { writeFileSync(DOC, doc.replace(mark, (_, x, y) => `${x}${out}\n${y}`)); console.log(`${DOC}의 잰 값을 바꿨어요.`); }
} finally {
  browser.kill(); server.kill();
  await wait(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* 크롬이 아직 파일을 쥐고 있으면 임시 폴더에 남긴다 */ }
}
process.exit(0);
