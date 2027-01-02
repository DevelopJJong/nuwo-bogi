// 월세를 10만 원 더 내면 방이 넓어지는지 센다. 같은 시군구에서 이웃한 두 월세 칸의 가운데 넓이를 견준다.
// 칸은 월세 10만 원 단위다. 40은 30만 원을 넘고 40만 원까지인 계약이다.

/** least: 칸마다 있어야 하는 계약 수, same: 크기가 똑같은 계약이 이 몫을 넘으면 한 건물에 쏠린 것으로 보고 뺀다, gap: 다르다고 볼 넓이 차이(㎡).
 *  아래는 놓아 보는 화면에 보일 쌍에만 쓴다. draws: 계약을 다시 뽑아 보는 횟수, sure: 그 가운데 낮은 칸이 더 넓어야 하는 몫(넘어야 한다), year: 낮은 칸에서 같은 해에 지은 계약이 이 몫 이상이면 한 건물에 몰린 것으로 보고 뺀다 */
export const RULE = { deposit: 1000, least: 30, same: 0.3, gap: 2, draws: 10000, sure: 0.95, year: 0.5 };

const median = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const round2 = (n) => Math.round(n * 100) / 100;
const most = (a) => Math.max(...Object.values(Object.groupBy(a, (x) => x)).map((l) => l.length));

/** 앞뒤 넓이 차이. 양수면 월세가 낮은 칸이 더 넓다 */
export const lost = (p) => round2(p.low.median - p.high.median);
export const isNarrower = (p) => lost(p) >= RULE.gap;
export const isWider = (p) => -lost(p) >= RULE.gap;
export const isNewer = (p) => p.low.built != null && p.high.built > p.low.built;

/** 놓아 보는 화면에 보일 만큼 확실한 쌍 */
export const isSure = (p) => isNarrower(p) && p.sure > RULE.sure && p.low.sameYear / p.low.count < RULE.year;

/** 씨앗이 같으면 늘 같은 차례로 나오는 수(mulberry32). 쌍마다 이름으로 씨앗을 정해서 다른 쌍이 늘거나 줄어도 값이 그대로다 */
function dice(name) {
  let a = 0;
  for (const c of name) a = (Math.imul(a, 31) + c.charCodeAt(0)) | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** 줄 세운 넓이에서 같은 수만큼 다시 뽑아 그 가운데 값을 구한다 */
function redraw(sorted, roll) {
  const n = sorted.length, hit = new Uint16Array(n), a = (n - 1) >> 1, b = n >> 1;
  for (let i = 0; i < n; i++) hit[Math.floor(roll() * n)]++;
  let seen = 0, first = null;
  for (let i = 0; ; i++) { seen += hit[i]; if (first === null && seen > a) first = sorted[i]; if (seen > b) return (first + sorted[i]) / 2; }
}
/** 두 칸의 계약을 여러 번 다시 뽑았을 때 낮은 칸이 더 넓었던 몫 */
function sureOf(low, high, name) {
  const roll = dice(name), [l, h] = [low, high].map((x) => x.toSorted((a, b) => a - b));
  let won = 0;
  for (let i = 0; i < RULE.draws; i++) if (redraw(l, roll) > redraw(h, roll)) won++;
  return Math.round((won / RULE.draws) * 1e4) / 1e4;
}

/** rows: 원룸 월세 계약 { code, area, deposit, rent, built }, regions: { slug, code }[] → 견준 쌍 모두와 그 수 */
export function stepPairs(rows, regions) {
  const byCode = Object.groupBy(rows.filter((r) => r.rent > 0 && r.deposit <= RULE.deposit), (r) => r.code), pairs = [];
  for (const { slug, code } of regions) {
    const cells = new Map(Object.entries(Object.groupBy(byCode[code] ?? [], (r) => Math.ceil(r.rent / 10) * 10)).map(([m, l]) => [+m, l]));
    const cell = (m) => {
      const l = cells.get(m);
      if (!l || l.length < RULE.least) return null;
      const areas = l.map((r) => r.area), built = l.map((r) => r.built).filter(Boolean);
      return most(areas) / l.length > RULE.same ? null : { monthly: m, median: round2(median(areas)), count: l.length, built: built.length ? Math.round(median(built)) : null, sameYear: built.length ? most(built) : 0 };
    };
    for (const m of [...cells.keys()].sort((a, b) => a - b)) {
      const low = cell(m), high = low && cell(m + 10); if (!high) continue;
      const p = { slug, low, high }, area = (x) => cells.get(x).map((r) => r.area);
      pairs.push(isNarrower(p) ? { ...p, sure: sureOf(area(m), area(m + 10), `${slug} ${m}`) } : p);
    }
  }
  const narrower = pairs.filter(isNarrower);
  return { ...RULE, compared: pairs.length, wider: pairs.filter(isWider).length, narrower: narrower.length, newer: narrower.filter(isNewer).length, shown: narrower.filter(isSure).length, pairs };
}
