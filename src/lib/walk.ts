// 3D에서 집 안을 걸을 때 갈 수 있는 바닥과 가는 길. 10cm 칸으로 본다. 단위 cm.
import type { Home } from './home.ts';
import type { Placed, Rect } from './layout.ts';
import { wallsOf, zonesOfHome } from './walls.ts';

const STEP = 10, BODY = 18; // 몸의 반지름. 걸어 다닐 길 50cm보다 조금 좁게 잡아 끼이지 않게 한다
export type Point = { x: number; y: number };
export type Ground = { cols: number; rows: number; ok: Uint8Array };

const off = (r: Rect, x: number, y: number) => Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.y - y, 0, y - r.y - r.h));
const at = (g: Ground, i: number): Point => ({ x: (i % g.cols) * STEP + STEP / 2, y: Math.floor(i / g.cols) * STEP + STEP / 2 });
const cell = (g: Ground, p: Point) => Math.min(g.rows - 1, Math.max(0, Math.floor(p.y / STEP))) * g.cols + Math.min(g.cols - 1, Math.max(0, Math.floor(p.x / STEP)));

export function groundOf(home: Home, placed: Placed[]): Ground {
  const cols = Math.ceil(home.w / STEP), rows = Math.ceil(home.h / STEP), g = { cols, rows, ok: new Uint8Array(cols * rows) };
  const zones = zonesOfHome(home), stops: Rect[] = [...placed.map((p) => p.rect), ...(home.counter ? [home.counter] : []), ...wallsOf(home).filter((w) => w.door !== 'in')];
  for (let i = 0; i < g.ok.length; i++) {
    const { x, y } = at(g, i);
    g.ok[i] = zones.some((z) => off(z, x, y) === 0) && stops.every((r) => off(r, x, y) >= BODY) ? 1 : 0;
  }
  return g;
}

const near = (g: Ground, i: number) => {
  const x = i % g.cols, out: number[] = [];
  if (x > 0) out.push(i - 1);
  if (x < g.cols - 1) out.push(i + 1);
  if (i >= g.cols) out.push(i - g.cols);
  if (i + g.cols < g.ok.length) out.push(i + g.cols);
  return out.filter((n) => g.ok[n]);
};
/** from에서 걸어서 닿는 칸마다 바로 앞 칸 */
function reach(g: Ground, from: number) {
  const back = new Int32Array(g.ok.length).fill(-1), line = [from];
  back[from] = from;
  for (let k = 0; k < line.length; k++) for (const n of near(g, line[k])) if (back[n] < 0) { back[n] = line[k]; line.push(n); }
  return { back, line };
}
const closest = (g: Ground, cells: Iterable<number>, p: Point) => {
  let best = -1, far = Infinity;
  for (const i of cells) { const c = at(g, i), d = Math.hypot(c.x - p.x, c.y - p.y); if (d < far) { far = d; best = i; } }
  return best;
};
const free = (g: Ground) => [...g.ok.keys()].filter((i) => g.ok[i]);
const clear = (g: Ground, a: Point, b: Point) => {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
  for (let i = 0; i <= n; i++) if (!g.ok[cell(g, { x: a.x + ((b.x - a.x) * i) / n || a.x, y: a.y + ((b.y - a.y) * i) / n || a.y })]) return false;
  return true;
};

export const stepOn = (g: Ground, p: Point) => p.x >= 0 && p.y >= 0 && p.x < g.cols * STEP && p.y < g.rows * STEP && !!g.ok[cell(g, p)];

/** 살림을 돌아서 가는 길. 닿을 수 없는 곳이면 갈 수 있는 가장 가까운 데까지 간다. */
export function pathTo(g: Ground, from: Point, to: Point): Point[] {
  const start = g.ok[cell(g, from)] ? cell(g, from) : closest(g, free(g), from);
  if (start < 0) return [];
  const { back, line } = reach(g, start), end = closest(g, line, to), way = [at(g, end)];
  for (let i = end; back[i] !== i; i = back[i]) way.push(at(g, back[i]));
  way.reverse();
  // 곧장 갈 수 있는 곳까지는 꺾지 않는다
  const out: Point[] = [];
  for (let i = 0; i < way.length - 1;) { let j = way.length - 1; while (j > i + 1 && !clear(g, way[i], way[j])) j--; out.push(way[j]); i = j; }
  return out;
}

/** 두 점을 이은 선이 네모를 지나는지 */
const crosses = (r: Rect, a: Point, b: Point) => {
  let from = 0, to = 1;
  for (const [p, d, lo, hi] of [[a.x, b.x - a.x, r.x, r.x + r.w], [a.y, b.y - a.y, r.y, r.y + r.h]]) {
    if (!d) { if (p < lo || p > hi) return false; continue; }
    const s = (lo - p) / d, e = (hi - p) / d; from = Math.max(from, Math.min(s, e)); to = Math.min(to, Math.max(s, e));
  }
  return from <= to;
};
/** 처음 설 자리와 볼 곳. 현관에서 걸어 들어올 수 있는 방 안에서, 살림이 가장 많이 한눈에 보이는 자리 */
export function entrance(home: Home, g: Ground, part: Rect, placed: Placed[] = [], tall: Rect[] = []): { spot: Point; look: Point } | null {
  const door = home.doors.find((d) => d.out), all = free(g);
  if (!all.length) return null;
  const from = closest(g, all, door ? (door.down ? { x: door.x + 30, y: door.y + door.len / 2 } : { x: door.x + door.len / 2, y: door.y - 30 }) : { x: 40, y: home.h - 40 }), { line } = reach(g, from);
  const rooms = home.spaces.filter((s) => s.id !== 'nook').map((s) => ({ x: s.x, y: s.y, w: s.room.w, h: s.room.h })).filter((r) => r.x < part.x + part.w - 1 && part.x < r.x + r.w - 1 && r.y < part.y + part.h - 1 && part.y < r.y + r.h - 1).sort((a, b) => b.w * b.h - a.w * a.h), room = rooms[0] ?? part; // 여럿이면 넓은 방부터
  const within = (list: number[]) => list.filter((i) => off(room, at(g, i).x, at(g, i).y) === 0), list = [within(line), within(all), line].find((l) => l.length)!, walls = wallsOf(home).filter((w) => w.door !== 'in');
  // 설 자리는 20cm마다 하나씩만 본다. 좁아서 하나도 안 걸리면 다 본다
  const some = list.filter((i) => !((i % g.cols) % 2) && !(Math.floor(i / g.cols) % 2)), spots = some.length ? some : list;
  const mids = placed.map((p) => ({ x: p.rect.x + p.rect.w / 2, y: p.rect.y + p.rect.h / 2 })).filter((p) => off(room, p.x, p.y) === 0), mid = { x: room.x + room.w / 2, y: room.y + room.h / 2 };
  let best = { spot: at(g, list[0]), look: mid }, top = -Infinity;
  for (const i of spots) {
    const spot = at(g, i), by = walls.filter((w) => off(w, spot.x, spot.y) < 85);
    // 키 큰 살림에 가린 것은 세지 않고, 코앞에 있는 살림을 보고 서지 않는다
    const seen = mids.filter((m) => !tall.some((r) => off(r, m.x, m.y) > 0 && crosses(r, spot, m))), close = placed.map((p) => ({ x: Math.min(p.rect.x + p.rect.w, Math.max(p.rect.x, spot.x)), y: Math.min(p.rect.y + p.rect.h, Math.max(p.rect.y, spot.y)) })).filter((q) => Math.hypot(q.x - spot.x, q.y - spot.y) < 75);
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8, dx = Math.cos(a), dy = Math.sin(a);
      let score = 0;
      // 보는 쪽 가까이에 벽이 있으면 화면이 벽으로 찬다
      for (const t of [-0.45, 0, 0.45]) if (by.some((w) => crosses(w, spot, { x: spot.x + Math.cos(a + t) * 85, y: spot.y + Math.sin(a + t) * 85 }))) score -= 0.7;
      for (const q of close) { const d = Math.hypot(q.x - spot.x, q.y - spot.y) || 1; if (((q.x - spot.x) * dx + (q.y - spot.y) * dy) / d > 0.7) score -= 0.9; }
      for (const m of seen) { const d = Math.hypot(m.x - spot.x, m.y - spot.y), front = ((m.x - spot.x) * dx + (m.y - spot.y) * dy) / d; if (d > 90 && front > 0.84) score += 1 + (front > 0.93 ? 0.3 : 0); }
      // 살림이 없으면 방 가운데를 멀리서 본다
      score += (((mid.x - spot.x) * dx + (mid.y - spot.y) * dy) / 1000) * 2;
      if (score > top) { top = score; best = { spot, look: { x: spot.x + dx * 100, y: spot.y + dy * 100 } }; }
    }
  }
  return best;
}
