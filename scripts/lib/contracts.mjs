// 계산에 쓰는 계약 목록. 원본에서 시군구, 전용면적, 보증금, 월세, 지은 해만 남긴다. 동 이름과 계약 날짜는 넣지 않는다.
// 갱신 계약은 새로 방을 구하는 값이 아니라서 뺀다. 자료: 국토교통부 실거래가
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import { REGIONS } from './regions.mjs';

const FILE = 'data/contracts.json.gz', TYPES = ['villa', 'officetel'];
/** 계약 하나에 적는 차례. 지은 해를 모르면 0 */
const FIELDS = ['area', 'deposit', 'rent', 'built'];

export async function packContracts(from, months, file = FILE) {
  const codes = {}; let total = 0;
  for (const { code } of REGIONS) {
    const rows = [];
    for (const type of TYPES) for (const ym of months) {
      const f = JSON.parse(await readFile(`${from}/${code}-${type}-${ym}.json`, 'utf8'));
      total += f.rows.length;
      for (const r of f.rows) if (r.contract !== '갱신' && r.area > 0) rows.push([r.area, r.deposit, r.rent, r.built ?? 0]);
    }
    codes[code] = rows.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]).flat();
  }
  await writeFile(file, gzipSync(JSON.stringify({ months: [...months].sort(), total, fields: FIELDS, codes }), { level: 9 }));
}
export async function readContracts(file = FILE) {
  const { months, total, fields, codes } = JSON.parse(gunzipSync(await readFile(file)));
  const rows = Object.entries(codes).flatMap(([code, l]) => Array.from({ length: l.length / fields.length }, (_, i) => ({ code, ...Object.fromEntries(fields.map((f, k) => [f, l[i * fields.length + k]])) })));
  return { months, total, rows };
}
