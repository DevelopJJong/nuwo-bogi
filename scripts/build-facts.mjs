// 주별 기록(data/tally)과 계약 목록(data/contracts.json.gz)에서 화면이 읽을 결과를 만든다. 답변 글은 여기 들어오지 않는다.
//   npm run facts  →  data/weeks/{주}.json
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { rankWindow } from './lib/score.mjs';
import { ITEM_QUESTIONS, REGION_LEAVES, WINDOW } from './lib/questions.mjs';
import { REGIONS, SIDOS } from './lib/regions.mjs';
import { weekLabel, weekText } from './lib/week.mjs';
import { leastFloor, swapFloors } from './lib/least.mjs';
import { stepPairs } from './lib/steps.mjs';
import { candidates, firstSet, toItem } from '../src/lib/furnish.ts';
import { LIVING_SLUGS } from '../src/lib/living.ts';
import { SPACE, TOPICS, countTopic } from './lib/topics.mjs';
import { readWeek, TALLY, unpack, weeksIn } from './lib/tally.mjs';
import { readContracts } from './lib/contracts.mjs';

const json = async (p) => JSON.parse(await readFile(p, 'utf8'));
const median = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
const round = (n, d = 1) => (n == null ? null : Math.round(n * 10 ** d) / 10 ** d);

const models = await json(`${TALLY}/models.json`);
const regionLeaves = await json(`${TALLY}/regions.json`);
const windowFrom = (w) => Array.from({ length: WINDOW }, (_, i) => new Date(Date.parse(w) - i * 7 * 864e5).toISOString().slice(0, 10));
const load = (slug, week) => Promise.all(windowFrom(week).map((w) => readWeek(w).then((q) => unpack(q[slug], slug))));

// 전국 질문이 4주 모두 있고 지역 질문도 거의 다 모인 가장 새 주를 쓴다. 덜 모였으면 지난주 결과가 그대로 남는다.
const regional = regionLeaves.flatMap((r) => r.leaves.filter((l) => REGION_LEAVES.includes(l.key)).map((l) => `${l.key}--${r.slug}`));
const mostly = async (w) => { const q = await readWeek(w); return regional.filter((s) => q[s]).length >= regional.length * 0.95; };
let week = null;
for (const w of await weeksIn()) {
  const sets = await Promise.all(Object.values(ITEM_QUESTIONS).map((s) => load(s, w)));
  if (sets.every((s) => s.every(Boolean)) && await mostly(w)) { week = w; break; }
}
if (!week) { console.error('전국 질문이 4주 치 모두 있는 주가 없어요. npm run collect:genrank 를 먼저 끝내 주세요.'); process.exit(1); }

const page = (slug) => `https://www.genrank.com/ko-kr/q/${slug}`;
const summarize = (r, top) => ({
  slug: r.latest.question.slug, text: r.latest.question.text, url: page(r.latest.question.slug),
  weeks: r.weeks, asked: r.asked, answers: r.answers,
  top: r.list.slice(0, top).map((e, i) => ({ rank: i + 1, id: e.id, slug: e.slug, name: e.name, mentions: e.mentions, ai: e.ai, score: round(e.score) })),
});

const items = {};
for (const [key, slug] of Object.entries(ITEM_QUESTIONS)) items[key] = summarize(rankWindow(await load(slug, week), models.national), 5);

// 자취 준비에 쓰는 질문. 두 번 이상 나온 이름만 적고, 그런 이름이 없으면 질문을 뺀다. 아직 재지 않은 질문이 있어도 나머지는 만든다.
// more: 질문 페이지에 쓰는 5위까지. by: 가장 새로 잰 주에 AI마다 앞쪽에 말한 이름 셋. before: 지난주에 매긴 1~5위
const living = {}, aiName = new Map(models.national.map((m) => [m.model_id, m.name])), often = (r) => r.list.filter((e) => e.mentions > 1);
for (const slug of LIVING_SLUGS) {
  const sets = await load(slug, week), r = rankWindow(sets, models.national), top = often(r).slice(0, 3);
  const last = rankWindow(await load(slug, windowFrom(week)[1]), models.national);
  if (r.latest && top.length) living[slug] = { text: r.latest.question.text, url: page(slug), weeks: r.weeks, answers: r.answers, top: top.map((e) => ({ name: e.name, mentions: e.mentions })),
    more: often(r).slice(0, 5).map((e) => ({ slug: e.slug, name: e.name, mentions: e.mentions, ai: e.ai })), before: often(last).slice(0, 5).map((e) => e.name),
    seen: weekText(windowFrom(week)[sets.indexOf(r.latest)]),
    by: models.national.flatMap((m) => {
      const a = r.latest.responses.find((x) => x.model_id === m.model_id && x.status === 'ok'), said = a?.entities.filter((e) => e.rank).sort((x, y) => x.rank - y.rank).map((e) => e.name);
      return said?.length ? [{ ai: aiName.get(m.model_id), said: [...new Set(said)].slice(0, 3) }] : [];
    }) };
}

// GenRank가 따로 재지 않는 시군구는 시도 전체 값을 같이 쓴다(g.wide에 그 이름이 있다).
const measured = {};
for (const { slug, leaves } of regionLeaves) {
  const out = measured[slug] = {};
  for (const l of leaves.filter((x) => REGION_LEAVES.includes(x.key))) {
    const r = rankWindow(await load(`${l.key}--${slug}`, week), models.regional);
    if (!r.latest || !r.list.length) continue;
    out[l.key] = { ...summarize(r, 3), provisional: !l.published, categoryUrl: `https://www.genrank.com/ko-kr/c/${l.key}/r/${slug}` };
  }
}

// 실거래가: 갱신 계약은 새로 방을 구하는 값이 아니라서 뺀다.
const { months, total: allContracts, rows: fresh } = await readContracts();
const seoul = fresh.filter((r) => r.code.startsWith('11')); // 첫 화면 문장은 서울 계약으로 센다
const pick = (deposit, monthly, rows = seoul) => rows.filter((r) => r.rent > monthly - 10 && r.rent <= monthly && r.deposit <= deposit);

const A = await json('data/assumptions.json');
const sizes = await json('data/sizes.json');
// 세탁기는 싱크대 아래 들어 있는 방이 많아서 좁은 방을 셀 때 뺀다. 세탁건조기는 그런 세탁기가 없는 방에 더 놓는 것으로 따로 센다.
const full = firstSet({ items }, sizes, A), set = full.filter((s) => s.item !== 'washer');
// 하나만 뺐을 때 바닥이 가장 많이 줄어드는 살림도 찾는다. 침대는 뺄 수 없다고 본다.
const places = (list) => list.map((s) => s.place);
const canDrop = set.map((s) => s.item).filter((k) => k !== 'bed');
const { all, drop: dropped, less } = await leastFloor({ all: places(set), ...Object.fromEntries(canDrop.map((k) => [k, places(set.filter((s) => s.item !== k))])) }, canDrop);
const need = round(all.m2 + A.bathKitchenEntry_m2, 2);

const small = (rows, m2) => rows.filter((r) => r.area < m2).length;
const drop = { item: dropped, need: round(less.m2 + A.bathKitchenEntry_m2, 2) };

// 품목 하나만 다른 순위 제품으로 바꿨을 때의 방. 살림 크기가 같으면 전에 찾아 둔 값을 쓴다(data/floors.json).
const memory = await json('data/floors.json').catch(() => ({}));
const other = full.flatMap((s) => candidates(s.item, { items }, sizes).filter((c) => c.size && !c.size.onTop).map((c) => {
  const list = (s.item === 'washer' ? full : set).map((x) => (x.item === s.item ? toItem(s.item, c.size, A) : x.place));
  return { item: s.item, id: c.id, list, key: JSON.stringify(list.map((i) => [i.id, i.w, i.d, i.front])) };
}));
const keyOf = (l) => JSON.stringify(l.map((i) => [i.id, i.w, i.d, i.front])), base = keyOf(places(set)), withWasher = keyOf(places(full));
if (!memory[withWasher]) memory[withWasher] = (await leastFloor({ all: places(full) }, [])).all;
const unseen = other.filter((o) => o.key !== base && !memory[o.key]), todoOf = (l) => Object.fromEntries(l.map((o) => [o.key, o.list]));
const todo = todoOf(unseen.filter((o) => o.item !== 'washer')), todoWash = todoOf(unseen.filter((o) => o.item === 'washer'));
if (Object.keys(todo).length) console.log(`바꾼 살림 ${Object.keys(todo).length}가지를 놓아 보는 중이에요.`);
const found = { ...memory, ...await swapFloors(all, places(set), todo), ...await swapFloors(memory[withWasher], places(full), todoWash), [base]: all };
const floors = Object.fromEntries([...new Set(other.map((o) => o.key))].map((k) => [k, found[k]]));
await writeFile('data/floors.json', JSON.stringify(floors, null, 1));
const swaps = other.flatMap(({ item, id, key }) => floors[key] ? [{ item, id, floor: floors[key].m2, room: { w: floors[key].w, h: floors[key].h }, need: round(floors[key].m2 + A.bathKitchenEntry_m2, 2) }] : []);

const checks = [];
for (const t of TOPICS) {
  const c = countTopic(t, await load(ITEM_QUESTIONS[t.q], week), models.national);
  if (c.said) checks.push({ id: t.id, q: t.q, needs: t.needs, title: t.title, about: t.about, ...c });
}

// 방 크기나 놓을 자리를 확인하라고 한 답변. 하나도 없는 것도 사실이라 그대로 남긴다.
const space = [];
for (const t of SPACE) { const c = countTopic(t, await load(ITEM_QUESTIONS[t.q], week), models.national); if (c.answers) space.push({ q: t.q, ...c }); }

const budget = { deposit: 1000, monthly: 60 };
const mine = pick(budget.deposit, budget.monthly);
const byRegion = REGIONS.filter((g) => g.sido === '서울').map((g) => {
  const rows = mine.filter((r) => r.code === g.code);
  return { slug: g.slug, name: g.name, count: rows.length, median: round(median(rows.map((r) => r.area))), tooSmall: rows.filter((r) => r.area < need).length };
});

const rowsOf = Object.groupBy(fresh, (r) => r.code);
const regions = Object.fromEntries(REGIONS.map((g) => [g.slug, { name: g.name, sido: g.sido, gu: g.gu, alias: g.alias, wide: g.wide, contracts: (rowsOf[g.code] ?? []).filter((r) => r.rent > 0).length, area: g.genrank in measured ? g.genrank : null }]));

// 같은 돈으로 구하는 원룸 크기를 시도끼리 견준다.
const sidoBudget = { deposit: 1000, monthly: 40 }, sidoOf = Object.fromEntries(REGIONS.map((g) => [g.code, g.sido]));
const cheap = Object.groupBy(pick(sidoBudget.deposit, sidoBudget.monthly, fresh).filter((r) => r.area <= A.homes[1].to_m2), (r) => sidoOf[r.code]);
const sidos = SIDOS.map((name) => { const l = cheap[name] ?? []; return { name, count: l.length, median: round(median(l.map((r) => r.area))), tooSmall: small(l, need) }; });

const out = {
  week, label: weekLabel(week), text: weekText(week), built: new Date().toISOString(),
  source: { genrank: 'GenRank.com', rent: '국토교통부 실거래가' }, items, living, regions, areas: measured,
  rent: { months, total: allContracts, used: fresh.length, seoul: seoul.length, sidoBudget, sidos, budget, count: mine.length, median: round(median(mine.map((r) => r.area))), byRegion },
  fit: {
    set: set.map((s) => ({ item: s.item, rank: s.rank, name: s.name, drawnAs: s.size.drawnAs ?? null, w: s.size.w, d: s.size.d, source: s.size.source, checked: s.size.checked })),
    floor: all.m2, room: { w: all.w, h: all.h }, need, tooSmall: small(mine, need),
    drop: { ...drop, floor: less.m2, room: { w: less.w, h: less.h }, tooSmall: small(mine, drop.need) },
    // 품목 하나만 이 제품으로 바꿨을 때. 1위 제품이면 위와 같은 값이다
    swaps: swaps.map((s) => ({ ...s, tooSmall: small(mine, s.need) })),
    // 화장실, 부엌, 현관 몫을 1㎡씩 다르게 봤을 때
    range: [-1, 0, 1].map((x) => ({ bathKitchenEntry: round(A.bathKitchenEntry_m2 + x), tooSmall: small(mine, need + x), dropped: small(mine, drop.need + x) })),
  },
  checks, space,
};
await mkdir('data/weeks', { recursive: true });
await writeFile(`data/weeks/${out.label}.json`, JSON.stringify(out, null, 1));

// 화면에서 고를 수 있는 조건마다 원룸, 투룸, 쓰리룸 차례로 [계약 건수, 가운데 크기, AI 1위 살림을 다 놓기에 좁은 방 건수].
// 계약 기록에 방 개수가 없어서 전용면적으로 나눈다(data/assumptions.json의 homes). 계약이 없는 조건은 적지 않고, 계약 원본도 싣지 않는다.
const deposits = [300, 500, 1000, 2000, 3000, 5000, 10000];
const rents = Array.from({ length: 13 }, (_, i) => 30 + i * 10);
const cells = {}, lows = {};
const kindOf = (m2) => (m2 <= A.homes[1].to_m2 ? 1 : m2 <= A.homes[2].to_m2 ? 2 : 3);
const QUARTER = 1000; // 지역 페이지에서 보여 줄 보증금
const quarter = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 4)]; };
for (const g of REGIONS) {
  const rows = rowsOf[g.code] ?? [], one = rows.filter((r) => kindOf(r.area) === 1);
  cells[g.slug] = Object.fromEntries(deposits.flatMap((d) => rents.flatMap((m) => {
    const hit = pick(d, m, rows);
    if (!hit.length) return [];
    return [[`${d}-${m}`, [1, 2, 3].map((k) => { const h = hit.filter((r) => kindOf(r.area) === k); return h.length ? [h.length, round(median(h.map((r) => r.area))), k === 1 ? small(h, need) : 0] : [0, null, 0]; })]];
  })));
  // 네 건 중 한 건은 이보다 작은 크기. 10건보다 적으면 말하지 않는다
  lows[g.slug] = rents.map((m) => { const hit = pick(QUARTER, m, one); return hit.length < 10 ? null : round(quarter(hit.map((r) => r.area))); });
}
// 월세를 한 칸 더 내면 가운데 방이 넓어지는지, 좁아지는지
const steps = stepPairs(fresh.filter((r) => kindOf(r.area) === 1), REGIONS);
await writeFile('data/rent.json', JSON.stringify({ months, source: out.source.rent, deposits, rents, cells, lows: { deposit: QUARTER, cells: lows }, steps }));
console.log(`이웃한 월세 칸 ${steps.compared}쌍: 넓어진 쌍 ${steps.wider}, 좁아진 쌍 ${steps.narrower}(그중 더 새 건물 ${steps.newer}), 화면에 보일 만큼 확실한 쌍 ${steps.shown}`);
console.log(`${out.text}: 전국 ${Object.keys(items).length}개, 지역 질문 ${Object.values(measured).reduce((n, r) => n + Object.keys(r).length, 0)}개, 계약 ${fresh.length}건 → data/weeks/${out.label}.json`);
