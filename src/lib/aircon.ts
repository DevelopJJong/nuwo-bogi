// 벽걸이 에어컨을 달 자리. 창 옆 벽의 천장 바로 밑을 먼저 본다. 바닥을 차지하지 않아 살림 자리에는 영향이 없다. 단위 cm.
import type { Home } from './home.ts';
import type { Item, Placed, Rect } from './layout.ts';

export type Aircon = { rect: Rect; turn: Placed['turn'] };
export type AirconSize = { w: number; d: number; h: number };
/** 천장에서 띄우는 틈 */
export const AIR_GAP = 8;

/** 방 1의 벽 가운데 문과 키 큰 살림을 피해 고른다. 달 곳이 없으면 null */
export function airconSpot(home: Home, placed: Placed[], items: Item[], { w, d, h }: AirconSize, ceiling: number): Aircon | null {
  const s = home.spaces[0], { room } = s, n = room.notch, low = ceiling - AIR_GAP - h;
  const hit = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const tall = placed.filter((p) => (items.find((i) => i.id === p.id)?.h ?? 0) > low).map((p) => p.rect);
  const doors = home.doors.map((o): Rect => (o.down ? { x: o.x - 8, y: o.y, w: 16, h: o.len } : { x: o.x, y: o.y - 8, w: o.len, h: 16 }));
  const spots: (Aircon & { cost: number })[] = [];
  const put = (turn: Aircon['turn'], rect: Rect, cost: number) => { if (![...tall, ...doors].some((r) => hit(rect, r))) spots.push({ turn, rect, cost }); };
  // 옆 벽은 창이 있는 위쪽부터 내려오며 본다. 꺾인 방의 오른쪽 벽은 꺾인 곳 아래부터다
  for (const turn of [1, 3] as const) for (let y = (turn === 1 && n ? n.h : 0) + 15; y + w <= room.h - 10; y += 10) {
    const rect = { x: s.x + (turn === 1 ? room.w - d : 0), y: s.y + y, w: d, h: w };
    const bed = placed.some((p) => p.id === 'bed' && hit(p.rect, rect));
    put(turn, rect, y + (bed ? 45 : 0) + (turn === 1 ? 0 : 5));
  }
  // 위쪽 벽에는 창을 낼 때가 많아 옆 벽에 자리가 없을 때만 단다
  for (let x = 10; x + w <= room.w - (n?.w ?? 0) - 10; x += 10) put(0, { x: s.x + x, y: s.y, w, h: d }, 1000 + x);
  return spots.sort((a, b) => a.cost - b.cost)[0] ?? null;
}
