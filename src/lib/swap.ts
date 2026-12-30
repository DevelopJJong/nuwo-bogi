// 방에 못 놓은 살림이 있을 때, 다른 순위 제품으로 바꾸면 들어가는지 찾는다.
import type { PlannerData } from './data.ts';
import type { ItemKey } from './furnish.ts';
import { solveHome, type Home } from './home.ts';
import { autoPlace, type Item } from './layout.ts';
import { DROP_ORDER, hopeless } from './solve.ts';
import type { Pick } from './start.ts';

/** 지금 놓은 것보다 한 군데라도 작은 다른 순위 제품. to는 choices의 차례 */
export type Alt = { key: ItemKey; to: number; rank: number; place: Item };
/** changes대로 바꾸면 gets가 새로 들어간다 */
export type Swap = { changes: { key: ItemKey; to: number }[]; gets: string[] };

export function altsFor(pick: Pick, data: PlannerData): Alt[] {
  return data.items.flatMap((i) => {
    const now = i.choices[pick.chosen[i.key]]?.place;
    if (!now || pick.off.includes(i.key) || pick.mine[i.key]) return []; // 직접 잰 살림은 바꾸라고 하지 않는다
    return i.choices.flatMap((c, to) => c.place && (c.place.w < now.w || c.place.d < now.d || c.place.front < now.front) ? [{ key: i.key, to, rank: c.rank, place: c.place }] : []);
  }).sort((a, b) => a.rank - b.rank);
}

const LIMIT = 1500; // 한 번 바꿔 볼 때 보는 배치 수
const size = (i: Item) => i.w * (i.d + i.front);

export function findSwaps(home: Home, items: Item[], left: string[], alts: Alt[]): Swap[] {
  if (!left.length || !alts.length) return [];
  const main = left.filter((id) => DROP_ORDER.includes(id));
  // 남은 것을 모두 넣는 방법부터, 없으면 가장 아쉬운 하나를 넣는 방법을 찾는다.
  const wants = [left, main, main.slice(-1)].filter((w, i, all) => w.length && all.findIndex((x) => x.join() === w.join()) === i);
  const change = (swap: Alt[]) => items.map((i) => swap.find((s) => s.key === i.id)?.place ?? i);
  for (const want of wants) {
    const out = left.filter((id) => !want.includes(id));
    const works = (swap: Alt[]) => {
      const all = change(swap), list = all.filter((i) => !out.includes(i.id));
      // 방이 하나면 빨리 걸러 낸다
      if (home.spaces.length === 1 && !items.some((i) => i.pin)) { const { room } = home.spaces[0]; if (hopeless(room, list) || !autoPlace(room, list, { limit: LIMIT }).all) return false; }
      // 버튼을 눌렀을 때 쓰는 계산으로도 똑같이 들어가야 권한다
      return solveHome(home, all).left.every((id) => out.includes(id));
    };
    const tell = (swap: Alt[]): Swap => ({ changes: swap.map(({ key, to }) => ({ key, to })), gets: want });
    // 하나만 바꾸기. 품목마다 순위가 가장 높은 것 하나씩
    const one: Alt[] = [];
    for (const a of alts) if (!one.some((o) => o.key === a.key) && works([a])) one.push(a);
    if (one.length) return one.slice(0, 3).map((a) => tell([a]));
    // 둘을 함께 바꾸기. 품목마다 가장 작은 것끼리만 본다
    const small = [...new Set(alts.map((a) => a.key))].map((k) => alts.filter((a) => a.key === k).sort((a, b) => size(a.place) - size(b.place))[0]);
    for (const [i, a] of small.entries()) for (const b of small.slice(i + 1)) if (works([a, b])) return [tell([a, b])];
  }
  return [];
}
