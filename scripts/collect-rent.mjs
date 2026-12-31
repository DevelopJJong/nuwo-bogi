// 국토교통부 전월세 실거래가(연립다세대, 오피스텔)를 구별, 월별로 받아 data/raw/rent 에 둔다.
//   npm run collect:rent            이번 달까지 최근 6개월. 지난 두 달은 신고가 더 들어오므로 다시 받는다.
//   받은 지 12시간이 안 된 것은 건너뛰니, 실패한 것이 있으면 한 번 더 돌리면 된다.
import { mkdir, writeFile, stat } from 'node:fs/promises';
import { REGIONS } from './lib/regions.mjs';
import { pool, sleep } from './lib/pool.mjs';
import { packContracts } from './lib/contracts.mjs';

const KEY = process.env.DATA_GO_KR_KEY;
if (!KEY) { console.error('DATA_GO_KR_KEY가 없어요. .env.local에 넣어 주세요.'); process.exit(1); }
const mask = (s) => String(s).replaceAll(KEY, '***').replaceAll(encodeURIComponent(KEY), '***');

const OUT = 'data/raw/rent';
const ROWS = 1000;
const TYPES = {
  villa: ['RTMSDataSvcRHRent', 'getRTMSDataSvcRHRent'],
  officetel: ['RTMSDataSvcOffiRent', 'getRTMSDataSvcOffiRent'],
};

/** 한국 시간으로 이번 달부터 거꾸로 n개월 */
export function recentMonths(n, now = new Date()) {
  const kst = new Date(now.getTime() + 9 * 3600e3);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth() - i, 1));
    return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  });
}

const num = (s) => Number(String(s ?? '').replace(/[,\s]/g, ''));
const text = (xml, tag) => xml.match(new RegExp(`<${tag}>([^<]*)</${tag}>`))?.[1]?.trim() ?? '';

async function page(type, code, ym, pageNo) {
  const [svc, op] = TYPES[type];
  const q = new URLSearchParams({ serviceKey: KEY, LAWD_CD: code, DEAL_YMD: ym, pageNo, numOfRows: ROWS });
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(`https://apis.data.go.kr/1613000/${svc}/${op}?${q}`, { signal: AbortSignal.timeout(30_000) });
      const xml = await res.text();
      if (res.ok && text(xml, 'resultCode') === '000') return xml;
      throw new Error(`HTTP ${res.status} ${text(xml, 'resultMsg') || text(xml, 'errMsg') || '응답을 읽지 못함'}`);
    } catch (e) {
      if (attempt >= 6) throw new Error(`${type} ${code} ${ym}: ${mask(e.message)}`);
      await sleep(700 * 2 ** attempt + Math.random() * 500);
    }
  }
}

async function collect({ type, code, ym }) {
  const rows = [];
  let total = Infinity;
  for (let p = 1; rows.length < total; p++) {
    const xml = await page(type, code, ym, p);
    total = num(text(xml, 'totalCount'));
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
    if (!items.length) break;
    for (const it of items) {
      rows.push({
        dong: text(it, 'umdNm'), area: num(text(it, 'excluUseAr')), deposit: num(text(it, 'deposit')),
        rent: num(text(it, 'monthlyRent')), built: num(text(it, 'buildYear')) || null,
        day: `${ym}${text(it, 'dealDay').padStart(2, '0')}`, contract: text(it, 'contractType'),
      });
    }
  }
  if (rows.length !== total) throw new Error(`${type} ${code} ${ym}: ${total}건 중 ${rows.length}건만 받음`);
  await writeFile(`${OUT}/${code}-${type}-${ym}.json`, JSON.stringify({ code, type, ym, total, fetched: new Date().toISOString(), rows }));
  return rows.length;
}

await mkdir(OUT, { recursive: true });
const months = recentMonths(6);
const fresh = new Set(months.slice(0, 2));
const jobs = [];
for (const { code } of REGIONS) for (const type of Object.keys(TYPES)) for (const ym of months) {
  const at = await stat(`${OUT}/${code}-${type}-${ym}.json`).then((s) => s.mtimeMs, () => 0);
  if (!at || (fresh.has(ym) && Date.now() - at > 12 * 3600e3)) jobs.push({ type, code, ym });
}
let count = 0; const failed = [];
// 초당 요청 수 제한이 있어 세 개씩, 조금 쉬어 가며 부른다.
await pool(jobs, 3, async (j) => { try { count += await collect(j); } catch (e) { failed.push(e.message); } await sleep(150); });
console.log(`${months.at(-1)}~${months[0]} | 요청 묶음 ${jobs.length}개, 계약 ${count}건, 실패 ${failed.length}개`);
// 모두 받았을 때만 계약 목록을 바꾼다. 하나라도 빠지면 전에 만든 목록이 그대로 남는다.
if (failed.length) { console.error(failed.slice(0, 10).join('\n')); process.exitCode = 1; } else await packContracts(OUT, months);
