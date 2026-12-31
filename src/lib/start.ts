// 고른 조건을 집과 살림으로 바꾼다. 첫 화면은 서버에서, 그 뒤는 브라우저에서 같은 계산을 쓴다.
import type { PlannerData, RegionData } from './data.ts';
import type { ItemKey } from './furnish.ts';
import { floorArea, homeFrom, homeOf, solveHome, type Dims, type Extra, type Home, type Kind } from './home.ts';
import type { Item, Placed } from './layout.ts';
import type { Shape } from './rooms.ts';
import type { Solved } from './solve.ts';
import { altsFor, findSwaps, type Swap } from './swap.ts';

/** 줄자로 잰 크기(cm). front: 앞에 비울 자리. h: 높이. 예전 주소에는 없을 수 있다 */
export type Mine = { w: number; d: number; front: number; h?: number };
/** 목록에 없는 내 살림 */
export type More = Mine & { id: string; name: string };
/** 붙박이장, 싱크대, 못 쓰는 자리. x, y는 집 전체의 왼쪽 위에서 잰 자리 */
export type FixKind = 'closet' | 'sink' | 'block';
export type Fix = Mine & { id: string; kind: FixKind; swing?: boolean; x: number; y: number; turn: Placed['turn'] };
/** own: 줄자로 잰 집. 있으면 계약 기록 대신 이 크기로 놓는다. mine: AI 추천 제품 대신 쓰는 직접 잰 크기 */
export type Pick = {
  kind: Kind; split: boolean; deposit: number; monthly: number; shape: Shape; own: Dims | null; // split: 분리형 원룸. kind가 1일 때만 켠다
  chosen: Record<ItemKey, number>; off: string[]; extras: string[]; mine: Record<string, Mine>; more: More[]; fixed: Fix[];
  balcony: number; built: boolean; // 베란다 깊이(cm, 없으면 0), 싱크대 아래 세탁기가 있는지
  have: ItemKey[]; ac: boolean; // 방에 원래 있어서 사지 않아도 되는 살림, 벽걸이 에어컨이 있는지
  ceiling: number; // 천장 높이(cm). 계약 기록에 없어서 어림한 값으로 시작한다
};
/** swaps: 바꾸면 들어가는 제품. 찾는 중이면 null */
export type View = Solved & { key: string; home: Home; items: Item[]; m2: number; swaps: Swap[] | null };

export const cellOf = (region: RegionData, p: { kind: Kind; deposit: number; monthly: number }) => region.cells[`${p.deposit}-${p.monthly}`]?.[p.kind - 1] ?? [0, null, 0];
export const extraOf = (p: Pick, data: PlannerData): Extra => ({ balcony: p.balcony, built: p.built ? data.built.counter : 0, cool: !p.off.includes('fridge') });
/** 집 종류마다 싱크대 아래 세탁기를 기본으로 둘지. 사진으로 본 원룸과 투룸에는 많았고, 쓰리룸은 본 곳이 적다. */
export const builtIn = (kind: Kind) => kind !== 3;
/** 싱크대 아래 세탁기를 넣고 뺀다. 넣으면 세탁건조기는 사지 않아도 된다 */
export const withBuilt = (p: Pick, on: boolean): Pick => ({ ...p, built: on, off: on ? [...new Set([...p.off, 'washer'])] : p.off.filter((k) => k !== 'washer') });
/** 방에 원래 있다고 보고 시작하는 살림. 광고 옵션을 본 원룸에는 옷장과 책상이 적힌 집이 많았고, 투룸과 쓰리룸에는 적었다. */
export const haveIn = (kind: Kind): ItemKey[] => (kind === 1 ? ['wardrobe', 'desk'] : []);
/** 재기 전에 어림하는 크기. 원래 있는 옷장은 천장 가까이 올라오는 붙박이장으로 본다 */
const sizeThere = (p: Pick, k: ItemKey, data: PlannerData): Mine | null => { const s = data.items.find((i) => i.key === k)!.choices[p.chosen[k]].place; return s && { w: s.w, d: s.d, h: k === 'wardrobe' ? data.fixtures.closet.h : s.h, front: s.front }; };
/** 방에 원래 있는 살림을 바꾼다. 크기는 고른 제품에서 시작한다 */
export function withHave(p: Pick, keys: ItemKey[], data: PlannerData): Pick {
  const mine = Object.fromEntries(Object.entries(p.mine).filter(([k]) => !p.have.some((h) => h === k)));
  for (const k of keys) mine[k] = p.have.includes(k) ? p.mine[k] : sizeThere(p, k, data)!;
  return { ...p, have: keys, mine, off: p.off.filter((k) => !keys.some((h) => h === k)) };
}
const sameSize = (p: Pick, k: ItemKey, data: PlannerData) => { const s = sizeThere(p, k, data), m = p.mine[k]; return !!s && !!m && s.w === m.w && s.d === m.d && s.h === m.h && s.front === m.front; };
/** 원래 있는 살림을 손대지 않았는지 */
export const haveAsIs = (p: Pick, data: PlannerData) => p.have.join() === haveIn(p.kind).join() && p.have.every((k) => sameSize(p, k, data));
export function homeFor(region: RegionData, p: Pick, data: PlannerData) {
  if (p.own) { const home = homeFrom(p.own, p.split, extraOf(p, data)); return { count: 0, median: null, small: 0, m2: floorArea(home), home }; }
  const [count, median, small] = cellOf(region, p);
  if (!count || median == null) return null;
  const home = homeOf(p.kind, p.shape, median, data.shares, p.split, extraOf(p, data));
  return { count, median, small, m2: p.kind === 1 && !p.split && !home.spaces.some((s) => s.id === 'nook') ? Math.round((median - data.bathKitchenEntry) * 10) / 10 : floorArea(home), home };
}
export function itemsFor(p: Pick, data: PlannerData): Item[] {
  const own = (id: string, it: Item | null): Item | null => (p.mine[id] ? { ...it, id, ...p.mine[id], rough: !p.mine[id].h } : it);
  // 원래 있는 옷장은 붙박이장 모양으로 그리고, 이미 들어와 있으니 천장보다 높게 보지 않는다
  const there = (it: Item | null): Item | null => (it && p.have.some((k) => k === it.id) ? { ...it, h: Math.min(it.h ?? data.plainHeight, p.ceiling), ...(it.id === 'wardrobe' ? { look: 'closet', swing: true } : {}) } : it);
  const main = data.items.flatMap((i) => { const it = there(own(i.key, i.choices[p.chosen[i.key]]?.place ?? null)); return it && !p.off.includes(i.key) ? [i.key === 'bed' ? { ...it, side: data.bedSide } : it] : []; });
  return [
    ...main, ...data.extras.filter((e) => p.extras.includes(e.key)).map((e) => own(e.key, e.place)!),
    ...p.more.map(({ name, ...m }) => ({ ...m, h: m.h ?? data.plainHeight, rough: !m.h })),
    ...p.fixed.map(({ kind, x, y, turn, ...f }) => ({ ...f, h: f.h ?? data.fixtures[kind].h, look: kind, pin: { x, y, turn } })),
  ];
}
/** 세탁기가 싱크대 아래 있는 원룸에 AI 1위 살림을 그대로 놓는가. 좁은 방 건수는 이 살림으로만 셌다. */
export const isFirst = (p: Pick, data: PlannerData) => p.kind === 1 && !p.split && p.built && p.off.join() === 'washer' && !p.extras.length && !p.more.length && !p.fixed.length && !p.balcony && p.have.every((k) => sameSize(p, k, data)) && Object.keys(p.mine).every((k) => p.have.some((h) => h === k)) && data.items.every((i) => p.chosen[i.key] === i.first);
/** 천장보다 높은 살림. 붙박이는 이미 그 집에 있으니 보지 않는다. */
export const tooTall = (items: Item[], ceiling: number) => items.filter((i) => !i.pin && (i.h ?? 0) > ceiling);
export const keyOf = (home: Home, items: Item[]) => JSON.stringify([home, items]);

/** 처음 보여 주는 조건. 살림은 크기를 아는 것 가운데 순위가 가장 높은 것 */
export const basePick = (data: PlannerData): Pick => ({
  kind: 1, split: false, deposit: 1000, monthly: 40, shape: 'long', own: null, off: ['washer'], extras: [], mine: {}, more: [], fixed: [], balcony: 0, built: true, have: [], ac: true, ceiling: data.ceiling,
  chosen: Object.fromEntries(data.items.map((i) => [i.key, i.first])) as Record<ItemKey, number>,
});

export function startOf(data: PlannerData, region: RegionData, at: Partial<Pick> = {}) {
  const pick = { ...basePick(data), ...at };
  const r = homeFor(region, pick, data)!, items = itemsFor(pick, data);
  const solved = solveHome(r.home, items);
  const view: View = { key: keyOf(r.home, items), home: r.home, items, m2: r.m2, ...solved, swaps: findSwaps(r.home, items, solved.left, altsFor(pick, data)) };
  return { pick, view };
}
