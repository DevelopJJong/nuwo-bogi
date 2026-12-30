// 손으로 옮긴 자리를 판정한다. 자동으로 찾은 자리와 같은 기준을 쓴다.
import { doorZone, frontZone, hit, inside, sideZones, unreached, RULES, type Item, type Placed, type Rect, type Room } from './layout.ts';

export type Issue = { kind: 'overlap' | 'wall' | 'front' | 'side' | 'door' | 'path'; ids: string[] };

/** 지금 자리에서 비워 둬야 하는 곳. 침대는 두 옆면 가운데 비어 있는 쪽을 고른다. */
export function zonesOf(p: Placed, it: Item, room: Room, all: Placed[]): Rect[] {
  const f = frontZone(it, p.rect, p.turn);
  const clear = (z: Rect) => inside(z, room) && !all.some((o) => o.id !== p.id && hit(z, o.rect));
  const sides = sideZones(it, p.rect, p.turn);
  const s = sides.find(clear) ?? sides.find((z) => inside(z, room)) ?? sides[0];
  return [f, s].filter((z): z is Rect => !!z);
}

export function judge(room: Room, placed: Placed[], items: Item[]): Issue[] {
  const out: Issue[] = [];
  const door = doorZone(room);
  const of = (id: string) => items.find((i) => i.id === id);
  const fixed = room.fixed ?? [], every = [...placed, ...fixed];
  const zoned = placed.flatMap((p) => { const it = of(p.id); return it ? [{ p, it, zones: zonesOf(p, it, room, every) }] : []; });

  placed.forEach((a, i) => every.slice(i + 1).forEach((b) => { if (hit(a.rect, b.rect)) out.push({ kind: 'overlap', ids: [a.id, b.id] }); }));
  const bumps = new Set(out.flatMap((o) => o.ids));
  for (const { p, it, zones } of zoned) {
    if (!inside(p.rect, room)) { out.push({ kind: 'wall', ids: [p.id] }); bumps.add(p.id); continue; }
    if (hit(p.rect, door)) out.push({ kind: 'door', ids: [p.id] });
    if (bumps.has(p.id)) continue; // 겹친 것부터 풀면 된다
    zones.forEach((z) => {
      const by = every.filter((o) => o.id !== p.id && hit(z, o.rect)).map((o) => o.id);
      if (by.length || !inside(z, room)) out.push({ kind: it.front && z === zones[0] ? 'front' : 'side', ids: [p.id, ...by] });
    });
  }
  // 싱크대 앞이나 다른 방으로 가는 문 앞을 막은 것
  for (const f of fixed) for (const z of f.zones) {
    const by = placed.filter((o) => !bumps.has(o.id) && hit(z, o.rect)).map((o) => o.id);
    if (by.length) out.push({ kind: 'front', ids: [f.id, ...by] });
  }
  const lost = (list: typeof zoned) => unreached(room, [...list.map(({ p, zones }) => ({ ...p, zones })), ...fixed], RULES);
  if (!out.length) {
    let now = lost(zoned);
    // 침대는 두 옆면이 다 비었으면 걸어갈 수 있는 쪽을 쓴다
    for (const z of zoned) if (z.it.side && now.includes(z.p.id)) {
      const other = sideZones(z.it, z.p.rect, z.p.turn).filter((s) => inside(s, room) && !every.some((o) => o.id !== z.p.id && hit(s, o.rect)));
      const f = frontZone(z.it, z.p.rect, z.p.turn);
      for (const s of other) { const next = lost(zoned.map((o) => (o === z ? { ...o, zones: f ? [f, s] : [s] } : o))); if (next.length < now.length) { now = next; break; } }
    }
    for (const id of now) out.push({ kind: 'path', ids: [id] });
  }
  return out;
}

/** 키만큼 누울 수 있는 바닥. 폭 60cm, 머리와 발 쪽에 5cm씩 더 본다. */
export function floorSpot(room: Room, placed: Placed[], height: number): Rect | null {
  const long = height + 10;
  for (const [w, h] of [[long, 60], [60, long]])
    for (let y = 0; y + h <= room.h; y += 5) for (let x = 0; x + w <= room.w; x += 5) {
      const r = { x, y, w, h };
      if (inside(r, room) && ![...placed, ...(room.fixed ?? [])].some((p) => hit(r, p.rect))) return r;
    }
  return null;
}
