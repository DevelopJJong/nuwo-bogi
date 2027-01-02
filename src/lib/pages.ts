// 주소별 페이지에 쓰는 값. 빌드할 때 서버에서만 부른다. 숫자는 모두 저장된 결과에서 온다.
import { FEW, items, living, pageSlugs, planner, region, rent, rules, sizes, week, type Choice, type ItemInfo } from './data.ts';
import { askPath } from './living.ts';
import type { ItemKey } from './furnish.ts';
import { floorArea, homeOf, solveHome, zonesHome, type Home } from './home.ts';
import type { Item, Rect } from './layout.ts';
import { encode } from './share.ts';
import type { Solved } from './solve.ts';
import { basePick, extraOf, haveIn, itemsFor, startOf, withBuilt, withHave, type Pick } from './start.ts';
import { isIt, josa, list, manwon, sizeText } from './words.ts';

export const label = (id: string) => rules.items[id as ItemKey]?.label ?? id;
export const total = week.fit.set.length;
/** 그 품목 페이지에서 놓는 살림 수. 세탁건조기는 싱크대 아래 세탁기가 없는 방에 더 놓는 것으로 본다 */
export const totalOf = (key: ItemKey) => total + (key === 'washer' ? 1 : 0);

// 첫 화면에서 처음 보여 주는 방. 살림이 하나 남고, 제품 하나를 바꾸면 다 들어가는 방을 고른다.
// 순위가 바뀌어 앞의 방이 그렇지 않게 되면 다음 방으로 넘어간다.
const ROOMS = [{ slug: 'seoul-dongjak', deposit: 1000, monthly: 60 }, { slug: 'seoul-seongbuk', deposit: 1000, monthly: 40 }, { slug: 'seoul-gwanak', deposit: 1000, monthly: 40 }];
const solvable = ({ slug, ...at }: (typeof ROOMS)[number]) => { const { view } = startOf(planner, region(slug), { ...withHave(basePick(planner), haveIn(1), planner), ...at }); return view.left.length > 0 && !!view.swaps?.some((s) => s.changes.length === 1 && s.gets.length === view.left.length); };
const { slug: HOME, ...HOME_AT } = ROOMS.find(solvable) ?? ROOMS.at(-1)!;
export { HOME, HOME_AT };
/** 첫 화면의 처음 상태. 옷장과 책상은 방에 원래 있는 것으로 본다 */
export const FIRST: Pick = { ...withHave(basePick(planner), haveIn(1), planner), ...HOME_AT };
export const base: Pick = { ...basePick(planner), ...HOME_AT };

// 놓아 본 방 ------------------------------------------------------------
export type Still = Solved & { home: Home; items: Item[]; zones: Record<string, Rect[]>; m2: number };
const seen = new Map<string, Still>();
/** 바닥 m2㎡인 길쭉한 방에 살림을 놓은 모습 */
export function still(m2: number, pick: Pick = base): Still {
  const key = JSON.stringify([m2, pick.chosen, pick.built]), have = seen.get(key);
  if (have) return have;
  const home = homeOf(1, 'long', m2 + rules.bathKitchenEntry_m2, planner.shares, false, extraOf(pick, planner)), all = itemsFor(pick, planner), s = solveHome(home, all), now = zonesHome(home, s.placed, all);
  const zones = Object.fromEntries(s.placed.map((p) => [p.id, p.zones.length ? p.zones : now[p.id] ?? []]));
  const got = { ...s, home, items: all, zones, m2: home.spaces.some((x) => x.id === 'nook') ? floorArea(home) : m2 };
  seen.set(key, got);
  return got;
}
export const floorOf = (area: number) => Math.round((area - rules.bathKitchenEntry_m2) * 10) / 10;
/** '7개가 다 들어가요', '소파를 빼면 6개가 들어가요' */
export function fits(s: Still) {
  const left = s.left.map(label), n = s.items.length;
  return !left.length ? `살림 ${n}개가 다 들어가요` : `${josa(list(left), '을/를')} 빼면 ${n - left.length}개가 들어가요`;
}

/** 고른 조건을 담아 첫 화면을 여는 주소 */
export const planHref = (slug: string, change: Partial<Pick> = {}) => `/#${encode({ slug, pick: { ...base, ...change }, at: null }, planner)}`;

// 지역 ------------------------------------------------------------------
export const DEPOSIT = rent.lows.deposit;
export { FEW };
export type Row = { monthly: number; count: number; median: number; small: number; low: number | null };
export function rowsOf(slug: string): Row[] {
  return rent.rents.flatMap((monthly, i) => {
    const [count, median, small] = rent.cells[slug][`${DEPOSIT}-${monthly}`]?.[0] ?? [0, null, 0]; // 원룸
    return count && median != null ? [{ monthly, count, median, small, low: rent.lows.cells[slug][i] }] : [];
  });
}
export const share = (r: Row) => Math.round((r.small / r.count) * 100);
/** main 계약이 가장 많은 월세, tight 좁은 방 비율이 가장 높은 월세, easy 여기서부터는 열 건에 한 건도 안 되는 월세 */
export function storyOf(slug: string) {
  const rows = rowsOf(slug), enough = rows.filter((r) => r.count >= FEW), by = (f: (r: Row) => number) => enough.reduce<Row | null>((a, r) => (!a || f(r) > f(a) ? r : a), null);
  const main = by((r) => r.count), top = by((r) => r.small / r.count), tight = top?.small ? top : null;
  const last = enough.findLastIndex((r) => r.small / r.count >= 0.1), easy = tight && last >= 0 ? enough[last + 1] ?? null : null;
  const g = week.regions[slug], rank = g.sido === '서울' ? week.items.town.top.find((t) => t.name === g.name || t.name === g.gu) : undefined; // 질문이 서울 이야기다
  return { rows, main, tight, easy, contracts: rows.reduce((s, r) => s + r.count, 0), town: rank ? { rank: rank.rank, slug: rank.slug, name: rank.name, url: week.items.town.url, text: week.items.town.text } : null };
}

const NARROW_FEW = 30;
/** 서울에서 좁은 방 비율이 높은 동네. 동네마다 가장 높은 월세 하나, 다섯 곳까지 */
export const narrow = {
  few: NARROW_FEW,
  list: pageSlugs.filter((s) => week.regions[s].sido === '서울').flatMap((slug) => {
    const top = rowsOf(slug).filter((r) => r.count >= NARROW_FEW && r.small > 0).sort((a, b) => b.small / b.count - a.small / a.count)[0];
    return top ? [{ slug, name: week.regions[slug].alias ?? week.regions[slug].name, ...top }] : [];
  }).sort((a, b) => b.small / b.count - a.small / a.count).slice(0, 5),
};

/** 지역 목록 페이지. 시도마다 지역 페이지가 있는 시군구 */
export const regionIndex = planner.sidos.map(({ name: sido }) => {
  const list = pageSlugs.filter((s) => week.regions[s].sido === sido).map((slug) => ({ slug, ...week.regions[slug] })).sort((x, y) => x.gu.localeCompare(y.gu, 'ko'));
  return { sido, id: list[0]?.slug.split('-')[0] ?? '', list, sum: week.rent.sidos.find((x) => x.name === sido)! };
}).filter((s) => s.list.length);

/** 지역 페이지에서 이어 볼 곳. near: 같은 시도, alike: 같은 월세로 구한 방 크기가 비슷한 곳 */
export function nextOf(slug: string) {
  const { monthly, median } = storyOf(slug).main!, { sido } = week.regions[slug];
  const at = (s: string) => rowsOf(s).find((r) => r.monthly === monthly && r.count >= FEW);
  const gap = (m: number) => Math.abs(m - median);
  const alike = pageSlugs.flatMap((s) => { const r = s !== slug && at(s); return r ? [{ slug: s, name: week.regions[s].name, median: r.median, count: r.count }] : []; }).sort((a, b) => gap(a.median) - gap(b.median) || b.count - a.count).slice(0, 5);
  return { sido, near: regionIndex.find((s) => s.sido === sido)!.list.filter((r) => r.slug !== slug), alike };
}

// 품목과 제품 ------------------------------------------------------------
export type Product = { info: ItemInfo; index: number; choice: Choice; floor: number; need: number; tooSmall: number };
const swapOf = (key: ItemKey, id: string) => week.fit.swaps.find((s) => s.item === key && s.id === id);
/** 크기를 알고 바닥에 놓는 제품만. 나머지는 페이지를 만들지 않는다. */
export const products: Product[] = items.flatMap((info) => info.choices.flatMap((choice, index) => {
  const s = choice.place && swapOf(info.key, choice.id);
  return s ? [{ info, index, choice, floor: s.floor, need: s.need, tooSmall: s.tooSmall }] : [];
}));
export const productsOf = (key: ItemKey) => products.filter((p) => p.info.key === key);
export const productPath = (p: Product) => `/item/${p.info.key}/${p.choice.slug}`;
export const withProduct = (p: Product): Pick => ({ ...(p.info.key === 'washer' ? withBuilt(base, false) : base), chosen: { ...base.chosen, [p.info.key]: p.index } });
/** 가구 질문은 브랜드만 추천한다. 크기는 그 브랜드의 제품 하나로 그렸다. */
export const BRAND_ONLY: ItemKey[] = ['wardrobe', 'desk', 'sofa'];
export const nameOf = (p: Product) => (BRAND_ONLY.includes(p.info.key) ? `${p.choice.name} ${p.info.label}` : p.choice.name);

/** 품목 페이지의 첫 문장. 다른 순위로 바꿨을 때 좁은 방이 줄어드는지 */
export function itemStory(key: ItemKey) {
  const all = productsOf(key), first = all[0], now = first.tooSmall, name = first.info.label;
  const best = all.reduce((a, b) => (b.tooSmall < a.tooSmall ? b : a)), worst = all.reduce((a, b) => (b.tooSmall > a.tooSmall ? b : a));
  const text = best.tooSmall < first.tooSmall ? `${josa(name, '을/를')} ${best.choice.rank}위로 바꾸면 좁은 방이 ${now}건에서 ${best.tooSmall}건으로 줄어요`
    : worst.tooSmall > first.tooSmall ? `${josa(name, '을/를')} ${worst.choice.rank}위로 바꾸면 좁은 방이 ${now}건에서 ${worst.tooSmall}건으로 늘어요`
    : `크기를 아는 ${josa(name, '은/는')} 어느 것을 골라도 좁은 방이 ${now}건으로 같아요`;
  return { all, first, best, text };
}
export const checksOf = (key: ItemKey) => planner.checks.filter((c) => c.needs.includes(key));

/** 이 제품을 놓고 월세마다 가운데 크기 방에 다 들어가는지. 첫 화면에 나오는 동네의 계약으로 본다 */
export const fitByRent = (pick: Pick) => rowsOf(HOME).filter((r) => r.count >= FEW).map((r) => ({ ...r, view: still(floorOf(r.median), pick) }));

/** 바닥에서 쓰는 넓이(㎡). use 살림이 깔고 앉는 자리, all 앞에 비울 자리까지 */
export const groundOf = (p: Product) => { const { w, d, front } = p.choice.place!, m2 = (cm2: number) => Math.round(cm2 / 1000) / 10; return { use: m2(w * d), all: m2(w * (d + front)) }; };
/** 1위 살림일 때와 견준 말 */
export const changeOf = (p: Product) => { const now = productsOf(p.info.key)[0].tooSmall, n = p.tooSmall; return n < now ? `좁은 방이 ${now}건에서 ${n}건으로 ${now - n}건 줄어요` : n > now ? `좁은 방이 ${now}건에서 ${n}건으로 ${n - now}건 늘어요` : `좁은 방은 ${now}건으로 그대로예요`; };
const seoul = `서울 월세 ${manwon(week.rent.budget.monthly)} 방 ${week.rent.count.toLocaleString('ko')}건`;
/** 제품 페이지의 질문에 바로 답하는 두 문장 */
export function productAnswer(p: Product) {
  const { choice: c, info } = p, h = sizes.products.find((s) => s.item === info.key && s.id === c.id)?.h;
  return `${josa(nameOf(p), '은/는')} 가로 ${c.w / 10}cm, 깊이 ${c.d / 10}cm${h ? `, 높이 ${h / 10}cm` : ''}예요. AI 추천 살림 ${totalOf(info.key)}개를 함께 놓으면 ${seoul} 중 ${p.tooSmall}건이 좁아요.`;
}
/** 옷장과 책상은 가구 브랜드를 물은 질문에서 왔다 */
const askedAs = (i: ItemInfo) => (i.question.url === week.items.furniture.url ? '가구 브랜드' : i.label);
/** 검색 결과에 보이는 짧은 설명 */
export const productNote = (p: Product) => `${nameOf(p)}${nameOf(p).length > 30 ? '' : ` ${sizeText(p.choice.w, p.choice.d)}`}. 다른 AI 추천 살림과 함께 놓으면 ${seoul} 중 ${p.tooSmall}건이 좁아요.`;
export const itemNote = (key: ItemKey) => { const { info } = productsOf(key)[0]; return `AI가 원룸 ${josa(askedAs(info), '으로/로')} 꼽은 1위는 ${isIt(info.choices[0].name)}. ${info.choices.length}위까지 ${info.label} 크기와 좁은 방의 수를 견줬어요.`; };
/** 품목 페이지의 질문에 바로 답하는 두 문장 */
export function itemAnswer(key: ItemKey) {
  const { info } = productsOf(key)[0], { first } = itemStory(key), top = info.choices[0];
  const brand = BRAND_ONLY.includes(key);
  return `AI가 가장 먼저 꼽은 ${josa(askedAs(info), '은/는')} ${isIt(top.name)}. ${first.choice.rank === 1 ? (brand ? `이 브랜드 ${josa(info.label, '을/를')}` : '이 제품을') : `크기를 아는 ${first.choice.rank}위 제품을`} 놓으면 ${seoul} 중 ${first.tooSmall}건이 살림 ${totalOf(key)}개를 다 놓기에 좁아요.`;
}

/** 사이트맵과 빌드 점검에 쓰는 모든 주소 */
export const paths = ['/', '/ready', '/how', '/region', ...pageSlugs.map((s) => `/region/${s}`), ...items.map((i) => `/item/${i.key}`), ...products.map(productPath), ...living.flatMap((s) => s.asks.map((a) => askPath(a.name)))];
