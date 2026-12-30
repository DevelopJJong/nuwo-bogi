// 살림 문이 어디까지 열리는지 잰다. 문짝을 1도씩 돌려 보며 다른 살림이나 벽에 처음 닿는 각도를 찾는다. 단위 cm.
import { spaceOf, type Home } from './home.ts';
import type { Item, Placed, Rect } from './layout.ts';

/** 문짝 하나. hinge: 경첩 자리(살림 왼쪽 끝에서), side: 1이면 왼쪽 경첩, -1이면 오른쪽 경첩. slide면 옆으로 미는 문 */
export type Leaf = { hinge: number; len: number; side: 1 | -1; slide: boolean };
/** angle: 열리는 각도(90이면 끝까지). by: 걸린 살림, 벽이면 'wall' */
export type Opened = { angle: number; by: string | null };
export const FULL = 90;

const split = (w: number, each: number) => Math.max(2, Math.round(w / each));
/** 세탁건조기 앞문의 반지름 */
export const drum = (w: number, h: number) => Math.min(w * 0.33, h * 0.27);
export function leavesOf(it: Item): Leaf[] {
  const { w } = it, look = it.look ?? it.id, pairs = (n: number): Leaf[] => Array.from({ length: n }, (_, i) => ({ hinge: ((i % 2 ? i + 1 : i) * w) / n, len: w / n, side: i % 2 ? -1 : 1, slide: false }));
  if (look === 'wardrobe') return pairs(split(w, 45));
  if (look === 'closet') return it.swing ? pairs(split(w, 45)) : pairs(split(w, 70)).map((l) => ({ ...l, slide: true }));
  if (look === 'fridge') return [{ hinge: 0, len: w, side: 1, slide: false }];
  // 문을 연 깊이는 제조사가 적은 값이다. 직접 넣은 크기면 앞에 비울 자리로 본다.
  if (look === 'washer') { const r = drum(w, it.h ?? 100); return [{ hinge: w / 2 - r, len: it.front || r * 2, side: 1, slide: false }]; }
  return [];
}

/** 살림이 놓인 방향의 좌표(가로 a, 앞으로 b)를 집 좌표로 바꾼다. */
export function toHome(p: Placed, a: number, b: number): [number, number] {
  const { x, y, w, h } = p.rect;
  return p.turn === 0 ? [x + a, y + b] : p.turn === 1 ? [x + w - b, y + a] : p.turn === 2 ? [x + w - a, y + h - b] : [x + b, y + h - a];
}
/** 문 끝이 있는 곳 */
export const tipOf = (l: Leaf, d: number, deg: number): [number, number] => { const t = (deg * Math.PI) / 180; return [l.hinge + l.side * l.len * Math.cos(t), d + l.len * Math.sin(t)]; };

/** 선분이 네모를 지나는가. 딱 붙은 것은 걸린 것으로 보지 않게 네모를 조금 줄인다. */
function crosses([x1, y1]: [number, number], [x2, y2]: [number, number], r: Rect) {
  const e = 0.6, box = [[x1, x2 - x1, r.x + e, r.x + r.w - e], [y1, y2 - y1, r.y + e, r.y + r.h - e]];
  let from = 0, to = 1;
  for (const [s, d, lo, hi] of box) {
    if (Math.abs(d) < 1e-9) { if (s < lo || s > hi) return false; continue; }
    const a = (lo - s) / d, b = (hi - s) / d;
    from = Math.max(from, Math.min(a, b)); to = Math.min(to, Math.max(a, b));
  }
  return from < to;
}

export function openings(home: Home, placed: Placed[], items: Item[]): Record<string, Opened[]> {
  const out: Record<string, Opened[]> = {};
  for (const p of placed) {
    const it = items.find((i) => i.id === p.id), leaves = it ? leavesOf(it) : [];
    if (!it || !leaves.length) continue;
    const s = spaceOf(home, p.rect), { w, h, notch } = s.room;
    const outside = ([x, y]: [number, number]) => x < s.x - 0.6 || y < s.y - 0.6 || x > s.x + w + 0.6 || y > s.y + h + 0.6 || (!!notch && x > s.x + w - notch.w + 0.6 && y < s.y + notch.h - 0.6);
    out[p.id] = leaves.map((l) => {
      if (l.slide) return { angle: FULL, by: null };
      const from = toHome(p, l.hinge, it.d);
      for (let deg = 1; deg <= FULL; deg++) {
        const tip = toHome(p, ...tipOf(l, it.d, deg)), other = placed.find((o) => o.id !== p.id && crosses(from, tip, o.rect));
        if (other || outside(tip)) return { angle: deg - 1, by: other?.id ?? 'wall' };
      }
      return { angle: FULL, by: null };
    });
  }
  return out;
}
/** 가장 덜 열리는 문짝. 다 끝까지 열리면 null */
export const worst = (list: Opened[] | undefined) => list?.filter((o) => o.by).sort((a, b) => a.angle - b.angle)[0] ?? null;
