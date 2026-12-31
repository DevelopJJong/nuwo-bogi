// 자리 찾기. 다 못 놓으면 무엇을 빼면 되는지까지 찾는다.
import { arrange } from './arrange.ts';
import { autoPlace, area, body, type Item, type Placed, type Room } from './layout.ts';

export type Solved = { placed: Placed[]; left: string[] };

/** 다 못 놓을 때 빼 보는 차례. 없어도 지낼 수 있는 것부터고, 침대는 끝까지 남긴다. */
export const DROP_ORDER = ['sofa', 'tv', 'desk', 'wardrobe', 'washer', 'fridge', 'bed'];

/** 살림이 차지하는 바닥만 더해도 방보다 크면 놓아 볼 필요가 없다. */
export const hopeless = (room: Room, items: Item[]) => (items.reduce((s, i) => s + i.w * i.d, 0) + (room.fixed ?? []).reduce((s, p) => s + p.rect.w * p.rect.h, 0)) / 1e4 + 0.64 > area(room);

/** 볼 배치 수. 휴대폰에서도 몇 초 안에 끝나게 정했다. */
const FIRST = 9000, THEN = 1500;

export function solve(room: Room, items: Item[]): Solved {
  const order = DROP_ORDER.flatMap((id) => items.filter((i) => i.id === id));
  const extras = items.filter((i) => !DROP_ORDER.includes(i.id));
  const fit = (list: Item[], limit: number) => {
    if (hopeless(room, list)) return null;
    const r = autoPlace(room, list, { limit });
    return r.all ? r.placed : null;
  };
  // 1. 다 놓일 때까지 앞에서부터 하나씩 뺀다.
  let out: Item[] = [], placed: Placed[] | null = null;
  for (let k = 0; k <= order.length && !placed; k++) {
    out = order.slice(0, k);
    placed = k === order.length ? [] : fit(order.slice(k), k ? THEN : FIRST);
  }
  // 2. 뺀 것 가운데 다시 넣어도 되는 것을 찾는다. 가장 아쉬운 것부터 넣어 본다.
  for (const it of [...out].reverse()) {
    const less = out.filter((x) => x !== it);
    if (!less.length) break; // 하나만 뺐는데 그것을 다시 넣으면 처음과 같다
    const p = fit(order.filter((x) => !less.includes(x)), THEN);
    if (p) { placed = p; out = less; }
  }
  // 3. 식탁이나 책장처럼 더한 것은 남은 자리에 하나씩 넣어 본다. 그래서 더한 것 때문에 앞의 살림이 빠지지는 않는다.
  const keep = order.filter((x) => !out.includes(x));
  for (const it of extras) {
    const p = fit([...keep, it], THEN);
    if (p) { placed = p; keep.push(it); } else out.push(it);
  }
  return { placed: arrange(room, keep, placed!), left: out.map((i) => i.id) };
}

/** 손으로 옮긴 뒤 살림을 바꾸면 나머지 자리는 그대로 둔다. 새로 넣은 것은 방 밖에 둔다. */
export function keepPlaces(before: Solved, items: Item[]): Solved {
  const placed: Placed[] = before.placed.flatMap((p) => {
    const it = items.find((i) => i.id === p.id);
    return it ? [{ ...p, rect: body(it, p.rect.x, p.rect.y, p.turn), zones: [] }] : [];
  });
  for (const i of items) if (i.pin && !placed.some((p) => p.id === i.id)) placed.push(pinned(i));
  return { placed, left: items.filter((i) => !placed.some((p) => p.id === i.id)).map((i) => i.id) };
}
/** 붙박이가 놓인 모습 */
export const pinned = (i: Item): Placed => ({ id: i.id, turn: i.pin!.turn, zones: [], rect: body(i, i.pin!.x, i.pin!.y, i.pin!.turn) });
