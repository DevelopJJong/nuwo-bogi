// 저장된 결과만 읽는다. 빌드할 때 서버에서만 부른다. API는 부르지 않는다.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { candidates, ITEM_KEYS, ITEMS, toItem, type ItemKey, type Question, type Rules, type Sizes } from './furnish.ts';
import type { Shares } from './home.ts';
import type { Item } from './layout.ts';
import type { FixKind } from './start.ts';
import { LIVING } from './living.ts';
import { sureOf, type Step, type Steps } from './steps.ts';

type Asked = {
  text: string; url: string; weeks: number; answers: number; top: { name: string; mentions: number }[];
  /** 질문 페이지에만 쓴다. 5위까지, 지난주 1~5위, AI마다 앞쪽에 말한 이름과 그 답변을 잰 주 */
  more: { slug: string; name: string; mentions: number; ai: number }[]; before: string[]; by: { ai: string; said: string[] }[]; seen: string;
};
type Answer = { url: string; answers: number; top: Asked['top'] };
type Pick = Question & { provisional: boolean; categoryUrl: string };
type Week = {
  week: string; label: string; text: string; built: string; items: Record<string, Question>; living: Record<string, Asked>;
  regions: Record<string, { name: string; sido: string; gu: string; alias: string | null; wide: string | null; contracts: number; area: string | null }>;
  /** GenRank가 재는 지역의 추천. 시군구를 따로 재지 않으면 여러 시군구가 같은 것을 쓴다 */
  areas: Record<string, Record<string, Pick>>;
  rent: { months: string[]; budget: { deposit: number; monthly: number }; count: number; used: number; sidos: { name: string; count: number; median: number | null; tooSmall: number }[]; sidoBudget: { deposit: number; monthly: number } };
  fit: {
    set: { item: ItemKey; rank: number; name: string; drawnAs: string | null; w: number; d: number; source: string; checked: string }[];
    floor: number; need: number; tooSmall: number;
    drop: { item: ItemKey; need: number; tooSmall: number };
    swaps: { item: ItemKey; id: string; floor: number; need: number; tooSmall: number }[];
    range: { bathKitchenEntry: number; tooSmall: number; dropped: number }[];
  };
  checks: { id: string; q: string; needs: string[]; title: string; about: string; answers: number; said: number }[];
};
type Extra = { label: string; w: number; d: number; h: number; front: number };
type Assumptions = Rules & { bathKitchenEntry_m2: number; door_cm: number; walk_cm: number; ceiling: number; mattress: number; plain_height: number; aircon: { label: string; name: string; w: number; d: number; h: number; source: string; ask: string }; extras: Record<string, Extra>; fixtures: Record<FixKind, Extra>; balcony: { deep: number }; built: { counter: number; w: number; d: number; h: number; source: string }; split: Shares['split']; split_plans: [string, number, number | null, number, number][]; homes: { [K in 1 | 2 | 3]: Shares[K] & { to_m2: number | null } } };
type Rent = { months: string[]; deposits: number[]; rents: number[]; cells: Record<string, Record<string, Cell[]>>; lows: { deposit: number; cells: Record<string, (number | null)[]> }; steps: Steps };

const read = <T,>(...p: string[]) => JSON.parse(readFileSync(join(process.cwd(), 'data', ...p), 'utf8')) as T;
const files = readdirSync(join(process.cwd(), 'data', 'weeks')).filter((f) => f.endsWith('.json')).sort();
export const week = read<Week>('weeks', files.at(-1)!);
const before = files.length > 1 ? read<Week>('weeks', files.at(-2)!) : null;
export const rules = read<Assumptions>('assumptions.json');
export const sizes = read<Sizes>('sizes.json');
export const rent = read<Rent>('rent.json');

/** [계약 건수, 가운데 전용면적, AI 1위 살림을 다 놓기에 좁은 방 건수]. 원룸, 투룸, 쓰리룸 차례로 하나씩 */
export type Cell = [number, number | null, number];
export type Choice = {
  rank: number; id: string; slug: string; name: string; mentions: number; place: Item | null; onTop: boolean;
  w: number; d: number; drawnAs: string | null; variant: string | null; source: string | null; sourceBy: string | null;
};
export type ItemInfo = { key: ItemKey; label: string; question: { text: string; url: string; answers: number }; first: number; choices: Choice[] };
export type RegionData = {
  /** wide: 지역 추천이 이 시군구가 아니라 더 넓은 곳의 값이면 그 이름. page: 지역 페이지가 있는지 */
  slug: string; name: string; wide: string | null; page: boolean; cells: Record<string, Cell[]>;
  /** 월세가 10만 원 낮은 칸의 가운데 방이 더 넓은 곳. 확실한 쌍과 화면에서 고를 수 있는 월세만 */
  steps: Step[];
  picks: { key: string; label: string; provisional: boolean; url: string; answers: number; top: { rank: number; slug: string; name: string; mentions: number }[] }[];
};
export type PlannerData = {
  /** 방에 따라 먼저 보여 줄 수 있는 질문만. 나머지는 /ready에 있다 */
  living: Record<string, Answer>; livingCount: number; /** 자취 준비 질문 모두. 챙긴 것을 셀 때 쓴다 */ livingSlugs: string[];
  week: string; items: ItemInfo[]; /** ask: 그 살림을 물은 AI 질문의 답. brand면 가구 브랜드만 추천한 질문이다 */
  extras: { key: string; label: string; place: Item; ask: (Answer & { brand: boolean }) | null }[]; aircon: { w: number; d: number; h: number };
  checks: { id: string; needs: string[]; title: string; about: string; answers: number; said: number; url: string }[];
  /** first: 시도를 바꿨을 때 처음 보여 줄 곳(계약이 가장 많은 곳) */
  sidos: { name: string; first: string }[]; regions: { slug: string; sido: string; gu: string; alias: string | null; name: string }[]; deposits: number[]; rents: number[]; months: string[]; bathKitchenEntry: number;
  /** 월세 칸을 견준 계약의 보증금 */
  stepDeposit: number;
  bedSide: number; shares: Shares; limits: { 1: number; 2: number }; fixtures: Record<FixKind, Extra>;
  /** balcony: 베란다의 처음 깊이. built: 세탁기가 든 싱크대의 가로와 그 세탁기 크기 */
  balcony: { deep: number }; built: { counter: number; w: number; d: number; h: number };
  /** 높이(cm). ceiling: 처음 천장, mattress: 침대 위에 그리는 매트리스, plainHeight: 이름만 아는 살림 */
  ceiling: number; mattress: number; plainHeight: number;
};

/** 품목마다 1~5위. 처음에는 크기를 아는 것 가운데 가장 높은 순위를 놓는다. 목록에는 3위까지와, 크기를 아는 4~5위만 보인다. */
export const items: ItemInfo[] = ITEM_KEYS.map((key) => {
  const q = week.items[ITEMS[key]];
  const choices = candidates(key, week, sizes).slice(0, 5).map((c): Choice => ({
    rank: c.rank, id: c.id, slug: c.slug, name: c.name, mentions: c.mentions, onTop: !!c.size?.onTop,
    place: c.size && !c.size.onTop ? toItem(key, c.size, rules) : null, w: c.size?.w ?? 0, d: c.size?.d ?? 0,
    drawnAs: c.size?.drawnAs ?? null, variant: c.size?.variant ?? null, source: c.size?.source ?? null, sourceBy: c.size?.sourceBy ?? null,
  }));
  return { key, label: rules.items[key].label, question: { text: q.text, url: q.url, answers: q.answers }, first: choices.findIndex((c) => c.place), choices };
});

/** 살림 질문마다 지난주와 견준 것. was: 1위가 바뀌었으면 지난주 1위, fresh: 지난주에는 5위 밖이던 이름 */
export const moves = before && { week: before.text, list: [...new Set(Object.values(ITEMS))].flatMap((q) => {
  const now = week.items[q], old = before.items[q]?.top.slice(0, 5), keys = ITEM_KEYS.filter((k) => ITEMS[k] === q);
  if (!old?.length) return [];
  const [first] = now.top, clean = (n: string) => n.replace(/\s*\([^)]*\)$/, '').replace(/\s*[·—]\s*/g, ' ');
  return [{ key: q, label: keys.length > 1 ? '가구' : rules.items[keys[0]].label, url: now.url, first: clean(first.name), was: first.id === old[0].id ? null : clean(old[0].name),
    fresh: now.top.slice(0, 5).filter((t) => t.id !== first.id && !old.some((o) => o.id === t.id)).map((t) => clean(t.name)) }];
}) };

const PICKS: Record<string, string> = {
  'services-realestate-agents': '부동산 중개업소', 'services-home-cleaning': '청소', 'places-dining': '맛집',
  'places-cafes': '카페', 'services-fitness-gyms': '헬스장', 'places-study-cafes': '스터디카페',
};
export const slugs = Object.keys(week.regions);
/** 지역 페이지에서 비교하려면 어느 월세든 원룸 계약이 FEW건은 있어야 한다. */
export const FEW = 10;
/** 놓아 보는 화면에 한 줄로 보이는 쌍 */
export const shownSteps = sureOf(rent.steps).filter((p) => rent.rents.includes(p.low.monthly) && rent.rents.includes(p.high.monthly));
export const hasPage = (slug: string) => rent.rents.some((m) => (rent.cells[slug][`${rent.lows.deposit}-${m}`]?.[0][0] ?? 0) >= FEW);
export const pageSlugs = slugs.filter(hasPage);
export function region(slug: string): RegionData {
  const g = week.regions[slug], picks = week.areas[g.area ?? ''] ?? {};
  return {
    slug, name: g.name, wide: g.wide, page: hasPage(slug), cells: rent.cells[slug], steps: shownSteps.filter((p) => p.slug === slug),
    picks: Object.keys(PICKS).filter((k) => picks[k]).map((k) => {
      const p = picks[k];
      return { key: k, label: PICKS[k], provisional: p.provisional, url: p.categoryUrl, answers: p.answers, top: p.top.map((t) => ({ rank: t.rank, slug: t.slug, name: t.name.replace(/\s*[·—]\s*/g, ' '), mentions: t.mentions })) };
    }),
  };
}

const plain = (name: string) => name.replace(/\s*[·—]\s*/g, ' ');
/** 자취 준비 질문. 결과가 있는 것만 */
export const living = LIVING.map((s) => ({ ...s, asks: s.asks.flatMap((a) => { const r = week.living[a.slug]; return r ? [{ slug: a.slug, name: a.name, now: !!a.now, ...r, top: r.top.map((t) => ({ ...t, name: plain(t.name) })), more: r.more.map((t) => ({ ...t, name: plain(t.name) })), before: r.before.map(plain), by: r.by.map((b) => ({ ...b, said: b.said.map(plain) })) }] : []; }) })).filter((s) => s.asks.length);
const asks = living.flatMap((s) => s.asks);

// 더 놓아 보는 살림마다 맞는 질문. 딱 맞는 질문이 없으면 원룸 가구 브랜드 질문을 쓰고, 그것도 맞지 않으면 비운다
const BRANDS = 'furniture-brands-small-apartments-ko', EXTRA_ASK: Record<string, string> = { hanger: 'home-storage-best-shelving-hanger-2', gap: 'home-storage-best-gap-storage', drawer: 'sturdy-chest-of-drawers', table: BRANDS, shelf: BRANDS, micro: BRANDS };
const askOf = (key: string) => { const a = asks.find((x) => x.slug === EXTRA_ASK[key]); return a ? { url: a.url, answers: a.answers, top: a.top, brand: a.slug === BRANDS } : null; };

export const planner: PlannerData = {
  living: Object.fromEntries(asks.filter((a) => a.now).map(({ slug, url, answers, top }) => [slug, { url, answers, top }])), livingCount: asks.length, livingSlugs: asks.map((a) => a.slug),
  week: week.text, items, months: rent.months, deposits: rent.deposits, rents: rent.rents, bathKitchenEntry: rules.bathKitchenEntry_m2, stepDeposit: rent.steps.deposit,
  bedSide: rules.items.bed.side!, shares: { ...rules.homes, split: rules.split }, limits: { 1: rules.homes[1].to_m2!, 2: rules.homes[2].to_m2! }, fixtures: rules.fixtures, balcony: rules.balcony, built: rules.built, ceiling: rules.ceiling, mattress: rules.mattress, plainHeight: rules.plain_height,
  extras: Object.entries(rules.extras).map(([key, e]) => ({ key, label: e.label, place: { id: key, w: e.w, d: e.d, h: e.h, front: e.front }, ask: askOf(key) })), aircon: { w: rules.aircon.w, d: rules.aircon.d, h: rules.aircon.h },
  checks: week.checks.map(({ q, ...c }) => ({ ...c, url: week.items[q].url })),
  sidos: [...new Set(slugs.map((s) => week.regions[s].sido))].map((name) => ({ name, first: slugs.filter((s) => week.regions[s].sido === name).reduce((a, b) => (week.regions[b].contracts > week.regions[a].contracts ? b : a)) })),
  regions: slugs.map((slug) => { const { sido, gu, alias, name } = week.regions[slug]; return { slug, sido, gu, alias: alias && !gu.startsWith(alias) ? alias : null, name }; }).sort((a, b) => a.gu.localeCompare(b.gu, 'ko')),
};
