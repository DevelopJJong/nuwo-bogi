// 지역표의 코드가 실거래가 API에서 그 시군구로 나오는지 확인한다(오피스텔 응답에 구 이름이 있다).
//   node --env-file-if-exists=.env.local scripts/check-regions.mjs [코드,코드...]
import { REGIONS } from './lib/regions.mjs';
import { pool, sleep } from './lib/pool.mjs';
const KEY = process.env.DATA_GO_KR_KEY, only = process.argv[2]?.split(',');
const text = (x, t) => x.match(new RegExp(`<${t}>([^<]*)</${t}>`))?.[1]?.trim() ?? '';
const list = only ? only.map((code) => ({ code, gu: '?' })) : REGIONS, out = [];
async function ask(svc, code, ym) {
  const q = new URLSearchParams({ serviceKey: KEY, LAWD_CD: code, DEAL_YMD: ym, pageNo: 1, numOfRows: 1 });
  for (let i = 1; ; i++) try {
    const r = await fetch(`https://apis.data.go.kr/1613000/RTMSDataSvc${svc}Rent/getRTMSDataSvc${svc}Rent?${q}`, { signal: AbortSignal.timeout(20000) }), x = await r.text();
    if (r.ok && text(x, 'resultCode') === '000') return { n: Number(text(x, 'totalCount')), gu: text(x, 'sggNm'), dong: text(x, 'umdNm') };
    throw new Error(`HTTP ${r.status}`);
  } catch (e) { if (i >= 4) return { n: `오류(${String(e.message).replaceAll(KEY, '***')})`, gu: '', dong: '' }; await sleep(800 * i); }
}
// 초당 요청 수 제한이 있어 하나씩 천천히 부른다. 256곳에 3분쯤 걸린다.
await pool(list, 1, async (g) => { const o = await ask('Offi', g.code, '202610'); await sleep(200); const v = await ask('RH', g.code, '202610'); await sleep(200); out.push({ ...g, o, v }); });
const odd = out.filter(({ gu, o, v }) => only || (o.gu && !o.gu.replace(/\s/g, '').includes(gu.replace(/\s/g, ''))) || (!o.n && !v.n) || typeof o.n === 'string' || typeof v.n === 'string');
for (const x of odd) console.log(x.code, x.gu, '| 오피스텔', x.o.n, x.o.gu, x.o.dong, '| 연립다세대', x.v.n, x.v.dong);
console.log(`${out.length}곳 확인, 살펴볼 것 ${odd.length}곳, 이름이 맞은 곳 ${out.filter((x) => x.o.gu && !odd.includes(x)).length}곳`);
