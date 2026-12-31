// 집을 이루는 벽을 토막으로 나눈다. 바닥 그림과 3D 그림이 같이 쓴다. 단위 cm.
import type { Home, Wet } from './home.ts';
import type { Placed, Rect } from './layout.ts';

export const THICK = 7;
/** down이면 세로 벽. low, high: 벽의 왼쪽(위쪽), 오른쪽(아래쪽)에 방이 있는지. door: 벽이 끊긴 문 자리면 안쪽 문인지 현관문인지 */
export type Wall = Rect & { down: boolean; low: boolean; high: boolean; door: 'in' | 'out' | null };
export type Zone = Rect & { notch?: { w: number; h: number } };

export const hallOf = (home: Home): Rect | null => {
  const hall = home.wet.filter((x) => x.id !== 'bath');
  if (!hall.length) return null;
  const x = Math.min(...hall.map((r) => r.x)), y = Math.min(...hall.map((r) => r.y));
  return { x, y, w: Math.max(...hall.map((r) => r.x + r.w)) - x, h: Math.max(...hall.map((r) => r.y + r.h)) - y };
};
/** 벽으로 둘러싸인 곳. 현관과 주방은 한 칸이다. */
export function zonesOfHome(home: Home): Zone[] {
  const hall = hallOf(home);
  return [...home.spaces.filter((s) => s.id !== 'nook').map((s) => ({ x: s.x, y: s.y, w: s.room.w, h: s.room.h, notch: s.room.notch })), ...(hall ? [hall] : []), ...home.wet.filter((x) => x.id === 'bath')];
}
const inZone = (z: Zone, x: number, y: number) => x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h
  && !(z.notch && x > z.x + z.w - z.notch.w && y < z.y + z.notch.h);
const corners = ({ x, y, w, h, notch: n }: Zone): [number, number][] => n
  ? [[x, y], [x + w - n.w, y], [x + w - n.w, y + n.h], [x + w, y + n.h], [x + w, y + h], [x, y + h]] : [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

export function wallsOf(home: Home): Wall[] {
  const zones = zonesOfHome(home), lines = new Map<string, { down: boolean; c: number; spans: [number, number][] }>();
  for (const z of zones) {
    const p = corners(z);
    p.forEach(([x1, y1], i) => {
      const [x2, y2] = p[(i + 1) % p.length], down = x1 === x2, c = down ? x1 : y1, key = `${down}${Math.round(c)}`;
      if (!lines.has(key)) lines.set(key, { down, c, spans: [] });
      lines.get(key)!.spans.push(down ? [Math.min(y1, y2), Math.max(y1, y2)] : [Math.min(x1, x2), Math.max(x1, x2)]);
    });
  }
  const has = (x: number, y: number) => zones.some((z) => inZone(z, x, y));
  return [...lines.values()].flatMap(({ down, c, spans }) => {
    const doors = home.doors.filter((d) => !!d.down === down && Math.abs((down ? d.x : d.y) - c) < 1).map((d) => ({ from: down ? d.y : d.x, to: (down ? d.y : d.x) + d.len, out: !!d.out }));
    const cuts = [...spans.flat(), ...doors.flatMap((d) => [d.from, d.to])].sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > 0.5);
    const runs: { p: number; q: number; low: boolean; high: boolean; door: Wall['door'] }[] = [];
    for (let i = 1; i < cuts.length; i++) {
      const p = cuts[i - 1], q = cuts[i], m = (p + q) / 2;
      if (!spans.some(([a, b]) => m > a && m < b)) continue;
      const low = down ? has(c - 1, m) : has(m, c - 1), high = down ? has(c + 1, m) : has(m, c + 1), d = doors.find((x) => m > x.from && m < x.to);
      const door = d ? (d.out ? 'out' as const : 'in' as const) : null, last = runs.at(-1);
      if (last && last.q === p && last.low === low && last.high === high && last.door === door) last.q = q;
      else runs.push({ p, q, low, high, door });
    }
    return runs.map(({ p, q, low, high, door }): Wall => {
      // 바깥벽은 방 바깥쪽으로 두께를 준다. 그래야 살림이 벽에 파묻히지 않는다.
      const from = low && high ? c - THICK / 2 : low ? c : c - THICK, mid = from + THICK / 2, out = !(low && high) && !door;
      const free = (v: number, side: number) => out && !runs.some((r) => r.p === v || r.q === v ? (side < 0 ? r.q === v : r.p === v) : false) && !(down ? has(mid, v + side) : has(v + side, mid));
      const a = p - (free(p, -1) ? THICK : 0), b = q + (free(q, 1) ? THICK : 0);
      return { ...(down ? { x: from, y: a, w: THICK, h: b - a } : { x: a, y: from, w: b - a, h: THICK }), down, low, high, door };
    });
  });
}

export const within = (r: Rect, x: number, y: number) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h;
/** 고른 방에 놓인 살림인지 */
export const inPart = (part: Rect, p: Placed) => within(part, p.rect.x + p.rect.w / 2, p.rect.y + p.rect.h / 2);

export type Spot = { x: number; y: number; turn: Placed['turn'] };
/** 화장실의 변기와 세면대 자리(가운데). 실제 배치가 아니라 화장실이라는 표시라서, 문과 겹치지 않게만 둔다. */
export function bathSpots(bath: Wet, home: Home): { toilet: Spot; basin: Spot | null } {
  const { x, y, w, h } = bath, foot = home.doors.some((d) => !d.down && Math.abs(d.y - y - h) < 1 && d.x + d.len > x && d.x < x + w);
  if (h > w) {
    const top = foot, ty = top ? y + 26 : y + h - 26;
    return { toilet: { x: x + w / 2, y: ty, turn: top ? 0 : 2 }, basin: h > 150 ? { x: x + w - 20, y: top ? y + 78 : y + h - 78, turn: 1 } : null };
  }
  return { toilet: { x: x + w - 26, y: y + h / 2, turn: 1 }, basin: w > 140 && !foot ? { x: x + w - 84, y: y + h - 20, turn: 2 } : null };
}
/** 싱크대가 등을 댄 벽 */
export const counterTurn = (c: Rect): Placed['turn'] => (c.h > c.w ? 3 : 2);
