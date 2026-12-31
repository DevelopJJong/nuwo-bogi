// 살림 배치 계산. 단위는 모두 cm. 화면과 스크립트가 같은 파일을 쓴다.
// 찾으면 "들어간다"고 말할 수 있다. 못 찾은 것은 정해 둔 자리(벽에 붙이기, 끝선 맞추기) 안에서 없다는 뜻이다.

export type Rect = { x: number; y: number; w: number; h: number };
/** notch: 오른쪽 위가 잘린 ㄱ자. fixed: 싱크대나 붙박이장, 다른 방으로 가는 문 앞처럼 먼저 자리를 차지한 것 */
export type Room = { w: number; h: number; notch?: { w: number; h: number }; fixed?: Placed[] };
export type Item = {
  id: string;
  w: number; // 벽을 따라가는 길이
  d: number; // 벽에서 나오는 깊이
  front: number; // 앞에 비워 둘 깊이(문 열기, 서 있기)
  h?: number; // 높이. 3D로 그릴 때와 천장에 닿는지 볼 때 쓴다
  swing?: boolean; // 붙박이장 문이 앞으로 열리는 여닫이인지. 없으면 미닫이
  rough?: boolean; // 높이를 확인하지 못해 어림한 높이로 그린 것
  side?: number; // 침대처럼 긴 옆면 한쪽에 비워 둘 폭
  look?: string; // 붙박이의 생김새(closet, sink, block)
  pin?: { x: number; y: number; turn: Placed['turn'] }; // 붙박이라 자동으로 옮기지 않는 자리(집 전체 좌표)
};
export type Placed = { id: string; rect: Rect; turn: 0 | 1 | 2 | 3; zones: Rect[] };
export type Rules = { door: number; walk: number };

export const RULES: Rules = { door: 80, walk: 50 };

export const hit = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function inside(r: Rect, room: Room) {
  if (r.x < 0 || r.y < 0 || r.x + r.w > room.w || r.y + r.h > room.h) return false;
  return !room.notch || !hit(r, notchRect(room));
}
const notchRect = (room: Room): Rect =>
  room.notch ? { x: room.w - room.notch.w, y: 0, w: room.notch.w, h: room.notch.h } : { x: 0, y: 0, w: 0, h: 0 };
export const area = (room: Room) => (room.w * room.h - (room.notch ? room.notch.w * room.notch.h : 0)) / 10000;
/** 방문은 왼쪽 아래 구석에 있다고 둔다. */
export const doorZone = (room: Room, rules = RULES): Rect => ({ x: 0, y: room.h - rules.door, w: rules.door, h: rules.door });

/** turn 0: 등이 위쪽 벽, 1: 오른쪽, 2: 아래, 3: 왼쪽 */
export function body(it: Item, x: number, y: number, turn: number): Rect {
  return turn % 2 === 0 ? { x, y, w: it.w, h: it.d } : { x, y, w: it.d, h: it.w };
}
export function frontZone(it: Item, r: Rect, turn: number): Rect | null {
  if (!it.front) return null;
  if (turn === 0) return { x: r.x, y: r.y + r.h, w: r.w, h: it.front };
  if (turn === 2) return { x: r.x, y: r.y - it.front, w: r.w, h: it.front };
  if (turn === 1) return { x: r.x - it.front, y: r.y, w: it.front, h: r.h };
  return { x: r.x + r.w, y: r.y, w: it.front, h: r.h };
}
/** 침대 긴 옆면 두 곳 */
export function sideZones(it: Item, r: Rect, turn: number): Rect[] {
  if (!it.side) return [];
  return turn % 2 === 0
    ? [{ x: r.x - it.side, y: r.y, w: it.side, h: r.h }, { x: r.x + r.w, y: r.y, w: it.side, h: r.h }]
    : [{ x: r.x, y: r.y - it.side, w: r.w, h: it.side }, { x: r.x, y: r.y + r.h, w: r.w, h: it.side }];
}

/** 벽에 붙는 살림이 놓일 만한 자리. 벽 끝이나 다른 살림, 비워 둘 자리의 끝선에 딱 맞거나 지나갈 폭만큼 띄운 곳을 본다.
 *  later를 주면 아직 안 놓은 그 살림이 사이에 들어갈 만큼 띄운 곳도 본다. */
function spots(it: Item, room: Room, edges: Rect[], walk: number, later: Item[]): Omit<Placed, 'id' | 'zones'>[] {
  const n = room.notch, out: Omit<Placed, 'id' | 'zones'>[] = [], gap = it.side ?? walk;
  // turn: 등이 닿는 벽, at: 벽의 위치, from~to: 벽이 이어지는 구간
  const walls: { turn: 0 | 1 | 2 | 3; at: number; from: number; to: number }[] = [
    { turn: 0, at: 0, from: 0, to: room.w - (n?.w ?? 0) },
    { turn: 1, at: room.w, from: n?.h ?? 0, to: room.h },
    { turn: 2, at: room.h, from: 0, to: room.w },
    { turn: 3, at: 0, from: 0, to: room.h },
  ];
  if (n) walls.push({ turn: 0, at: n.h, from: room.w - n.w, to: room.w }, { turn: 1, at: room.w - n.w, from: 0, to: n.h });
  for (const { turn, at, from, to } of walls) {
    const max = to - it.w;
    if (max < from) continue;
    const along = new Set<number>(), add = (p: number) => { if (p >= from && p <= max) along.add(p); };
    add(from); add(max); add(from + gap); add(max - gap);
    for (const e of edges) {
      const s = turn % 2 === 0 ? e.x : e.y, f = s + (turn % 2 === 0 ? e.w : e.h);
      // 벽을 따라 겹치지 않는 살림의 끝선도 줄을 맞추는 데 쓰인다
      add(f); add(s - it.w); add(f + gap); add(s - it.w - gap);
      for (const o of later) { add(f + o.w); add(s - it.w - o.w); }
    }
    for (const o of later) { add(from + o.w); add(max - o.w); add(from + o.d); add(max - o.d); }
    for (const p of along) {
      const x = turn === 0 || turn === 2 ? p : turn === 1 ? at - it.d : 0;
      const y = turn === 0 ? at : turn === 2 ? at - it.d : p;
      out.push({ turn, rect: body(it, x, y, turn) });
    }
  }
  return out;
}

/** 놓인 것들을 피해 폭 walk인 사람이 문에서 각 살림 앞까지 갈 수 있나 */
export const reachable = (room: Room, placed: Placed[], rules = RULES) => !unreached(room, placed, rules).length;

/**
 * 문에서 걸어갈 수 없는 살림. 사람은 한 변이 walk인 네모로 본다.
 * 네모가 살림이나 벽에 딱 닿는 좌표만 모아 길을 찾으므로 폭이 정확히 50cm인 길도 놓치지 않는다.
 */
export function unreached(room: Room, placed: Placed[], rules = RULES): string[] {
  const k = rules.walk, blocks = placed.map((p) => p.rect);
  if (room.notch) blocks.push(notchRect(room));
  const need = placed.filter((p) => p.zones.length);
  if (!need.length) return [];
  const door = doorZone(room, rules);
  const axis = (max: number, at: 'x' | 'y', len: 'w' | 'h') => {
    const s = new Set<number>([0, max, door[at], door[at] + door[len] - k]);
    for (const b of blocks) { s.add(b[at] - k); s.add(b[at] + b[len]); }
    for (const p of need) for (const z of p.zones) { s.add(z[at] - k + 1); s.add(z[at] + z[len] - 1); }
    return [...s].filter((v) => v >= 0 && v <= max).sort((a, b) => a - b);
  };
  if (room.w < k || room.h < k) return need.map((p) => p.id);
  const xs = axis(room.w - k, 'x', 'w'), ys = axis(room.h - k, 'y', 'h'), nx = xs.length;
  const free = (x: number, y: number) => { for (const b of blocks) if (x < b.x + b.w && b.x < x + k && y < b.y + b.h && b.y < y + k) return false; return true; };
  const seen = new Uint8Array(nx * ys.length), queue: number[] = [];
  xs.forEach((x, i) => ys.forEach((y, j) => { if (x + k <= door.x + door.w && y >= door.y && free(x, y)) { seen[j * nx + i] = 1; queue.push(j * nx + i); } }));
  const left = new Set(need);
  for (let q = 0; q < queue.length && left.size; q++) {
    const i = queue[q] % nx, j = (queue[q] - i) / nx, x = xs[i], y = ys[j];
    // 베란다 문은 앞에 서는 것으로는 모자라고, 문 폭 안으로 지나갈 수 있어야 한다
    for (const p of left) if (p.id === 'to-balcony' ? x >= p.rect.x && x + k <= p.rect.x + p.rect.w && y === p.rect.y : p.zones.some((z) => x < z.x + z.w && z.x < x + k && y < z.y + z.h && z.y < y + k)) left.delete(p);
    for (let d = 0; d < 4; d++) {
      const a = i + (d === 0 ? 1 : d === 1 ? -1 : 0), b = j + (d === 2 ? 1 : d === 3 ? -1 : 0), n = b * nx + a;
      if (a < 0 || b < 0 || a >= nx || b >= ys.length || seen[n]) continue;
      // 두 자리 사이에 얇은 살림이 끼어 있을 수 있어 가운데도 본다
      if (free(xs[a], ys[b]) && free((x + xs[a]) / 2, (y + ys[b]) / 2)) { seen[n] = 1; queue.push(n); }
    }
  }
  return [...left].map((p) => p.id);
}

function rng(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

/**
 * 살림을 하나씩 놓아 보고, 막히면 되돌아가 다른 자리를 본다. 남은 자리가 적은 살림부터 놓는다.
 * 어떤 자리는 옆 살림이 먼저 놓여야 후보가 되므로, 놓는 차례를 섞어 passes번 끝까지 다시 본다.
 * 한 번이 너무 길어지면 끊고 다시 시작하고, 그때마다 더 오래 본다. 모두 합해 limit을 넘기지 않는다.
 * 앞 절반은 딱 맞는 자리만, 뒤 절반은 띄운 자리까지 본다. 둘이 서로 다른 배치를 찾아낸다.
 */
export function autoPlace(room: Room, items: Item[], opt: { rules?: Rules; limit?: number; passes?: number } = {}) {
  const { rules = RULES, limit = 12000, passes = 12 } = opt;
  const door = doorZone(room, rules), fixed = room.fixed ?? [];
  let placed: Placed[] = [...fixed], best: Placed[] = [...fixed], steps = 0, stop = 0, round = 0, wide = false;
  /** 놓을 수 있는 자리. most개를 채우면 그만 센다. */
  const options = (it: Item, most: number, later: Item[]): Placed[] => {
    const edges = [door], out: Placed[] = [];
    for (const p of placed) edges.push(p.rect, ...p.zones);
    for (const { rect, turn } of spots(it, room, edges, rules.walk, later)) {
      if (!inside(rect, room) || hit(rect, door) || placed.some((p) => hit(rect, p.rect) || p.zones.some((z) => hit(rect, z)))) continue;
      const f = frontZone(it, rect, turn);
      const zones = it.side ? sideZones(it, rect, turn).map((z) => (f ? [f, z] : [z])) : [f ? [f] : []];
      for (const zs of zones) if (zs.every((z) => inside(z, room) && !placed.some((p) => hit(z, p.rect)))) out.push({ id: it.id, rect, turn, zones: zs });
      if (out.length >= most) break;
    }
    return out;
  };
  const go = (rest: Item[], rand: () => number): boolean => {
    // 살림을 더 놓는다고 막힌 길이 열리지는 않으니 여기서 돌아간다
    if (placed.length && !reachable(room, placed, rules)) return false;
    if (placed.length > best.length) best = [...placed];
    if (!rest.length) return true;
    if (++steps > stop) return false;
    let next: Placed[] = [], who = rest[0], few = Infinity;
    for (const it of rest) {
      const mix = round ? 0.3 + rand() * 1.4 : 1;
      const o = options(it, few / mix, wide ? rest.filter((x) => x !== it) : []);
      if (!o.length) return false; // 하나라도 놓을 곳이 없으면 이 길은 막혔다
      if (o.length * mix < few) { next = o; who = it; few = o.length * mix; }
    }
    const others = rest.filter((i) => i !== who);
    for (const { p } of next.map((p) => ({ p, k: rand() })).sort((a, b) => a.k - b.k)) {
      placed.push(p);
      if (go(others, rand)) return true;
      placed.pop();
      if (steps > stop) return false;
    }
    return false;
  };
  let all = false;
  for (const half of [1, 2]) {
    const end = (limit * half) / 2;
    wide = half === 2; round = 0;
    for (let full = 0; !all && items.length && full < passes / 2 && steps < end; round++) {
      placed = [...fixed]; stop = Math.min(end, steps + 60 * 2 ** (round >> 1));
      all = go(items, rng(round * 7919 + 17));
      if (steps <= stop) full++;
    }
  }
  const mine = best.filter((p) => !fixed.includes(p));
  return { placed: mine, all, missing: items.filter((i) => !mine.some((p) => p.id === i.id)).map((i) => i.id) };
}
