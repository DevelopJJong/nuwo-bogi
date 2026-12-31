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
  ceiling: number; // 천장 높이(cm). 계약 기록에 없어서 어림한 값으로 시작한다
};
/** swaps: 바꾸면 들어가는 제품. 찾는 중이면 null */
export type View = Solved & { key: string; home: Home; items: Item[]; m2: number; swaps: Swap[] | null };

export const cellOf = (region: RegionData, p: { kind: Kind; deposit: number; monthly: number }) => region.cells[`${p.deposit}-${p.monthly}`]?.[p.kind - 1] ?? [0, null, 0];
const extraOf = (p: Pick, data: PlannerData): Extra => ({ balcony: p.balcony, built: p.built ? data.built.counter : 0 });
export function homeFor(region: RegionData, p: Pick, data: PlannerData) {
  if (p.own) { const home = homeFrom(p.own, p.split, extraOf(p, data)); return { count: 0, median: null, small: 0, m2: floorArea(home), home }; }
  const [count, median, small] = cellOf(region, p);
  if (!count || median == null) return null;
  const home = homeOf(p.kind, p.shape, median, data.shares, p.split, extraOf(p, data));
  return { count, median, small, m2: p.kind === 1 && !p.split ? Math.round((median - data.bathKitchenEntry) * 10) / 10 : floorArea(home), home };
}
export function itemsFor(p: Pick, data: PlannerData): Item[] {
  const own = (id: string, it: Item | null): Item | null => (p.mine[id] ? { ...it, id, ...p.mine[id], rough: !p.mine[id].h } : it);
  const main = data.items.flatMap((i) => { const it = own(i.key, i.choices[p.chosen[i.key]]?.place ?? null); return it && !p.off.includes(i.key) ? [i.key === 'bed' ? { ...it, side: data.bedSide } : it] : []; });
  return [
    ...main, ...data.extras.filter((e) => p.extras.includes(e.key)).map((e) => own(e.key, e.place)!),
    ...p.more.map(({ name, ...m }) => ({ ...m, h: m.h ?? data.plainHeight, rough: !m.h })),
    ...p.fixed.map(({ kind, x, y, turn, ...f }) => ({ ...f, h: f.h ?? data.fixtures[kind].h, look: kind, pin: { x, y, turn } })),
  ];
}
/** AI 1위 살림을 원룸에 그대로 놓는가. 좁은 방 건수는 이 살림으로만 셌다. */
export const isFirst = (p: Pick, data: PlannerData) => p.kind === 1 && !p.split && !p.off.length && !p.extras.length && !p.more.length && !p.fixed.length && !p.balcony && !p.built && !Object.keys(p.mine).length && data.items.every((i) => p.chosen[i.key] === i.first);
/** 천장보다 높은 살림. 붙박이는 이미 그 집에 있으니 보지 않는다. */
export const tooTall = (items: Item[], ceiling: number) => items.filter((i) => !i.pin && (i.h ?? 0) > ceiling);
export const keyOf = (home: Home, items: Item[]) => JSON.stringify([home, items]);

/** 처음 보여 주는 조건. 살림은 크기를 아는 것 가운데 순위가 가장 높은 것 */
export const basePick = (data: PlannerData): Pick => ({
  kind: 1, split: false, deposit: 1000, monthly: 40, shape: 'long', own: null, off: [], extras: [], mine: {}, more: [], fixed: [], balcony: 0, built: false, ceiling: data.ceiling,
  chosen: Object.fromEntries(data.items.map((i) => [i.key, i.first])) as Record<ItemKey, number>,
});

export function startOf(data: PlannerData, region: RegionData, at: Partial<Pick> = {}) {
  const pick = { ...basePick(data), ...at };
  const r = homeFor(region, pick, data)!, items = itemsFor(pick, data);
  const solved = solveHome(r.home, items);
  const view: View = { key: keyOf(r.home, items), home: r.home, items, m2: r.m2, ...solved, swaps: findSwaps(r.home, items, solved.left, altsFor(pick, data)) };
  return { pick, view };
}
