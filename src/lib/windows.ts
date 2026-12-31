// 창을 낼 자리. 계약 기록에 없어서, 바깥벽 가운데 키 큰 살림과 에어컨을 피해 어림한다. 바닥 그림과 3D 그림이 같이 쓴다. 단위 cm.
import type { Aircon } from './aircon.ts';
import type { Home } from './home.ts';
import type { Item, Placed, Rect } from './layout.ts';
import { wallsOf, type Wall } from './walls.ts';

export const WINDOW_W = 110;
/** wall: 창이 난 벽. at: 벽을 따라 창이 시작하는 곳. room: 창이 난 방 */
export type Window = { wall: Wall; at: number; room: Rect };

export function windowsOf(home: Home, placed: Placed[], items: Item[], air?: Aircon | null): Window[] {
  const walls = wallsOf(home).filter((w) => !w.door && w.low !== w.high), out = home.spaces.some((s) => s.id === 'balcony');
  // 침대는 머리판이 선 쪽만 높다
  const head = ({ rect: r, turn }: Placed): Rect => (turn === 0 ? { ...r, h: 6 } : turn === 2 ? { ...r, y: r.y + r.h - 6, h: 6 } : turn === 1 ? { ...r, x: r.x + r.w - 6, w: 6 } : { ...r, w: 6 });
  const tall = placed.filter((p) => (items.find((i) => i.id === p.id)?.h ?? 75) > 95).map((p) => (p.id === 'bed' ? head(p) : p.rect));
  // 베란다가 붙은 방은 베란다 유리문이 창을 대신한다
  return home.spaces.filter((s) => s.id !== 'nook' && (!out || s.id !== 'r1')).flatMap((s) => {
    const R = { x: s.x, y: s.y, w: s.room.w, h: s.room.h };
    const spots = walls.flatMap((w) => {
      const near = w.down ? (w.high ? Math.abs(w.x + w.w - R.x) : Math.abs(w.x - R.x - R.w)) : (w.high ? Math.abs(w.y + w.h - R.y) : Math.abs(w.y - R.y - R.h));
      if (near > 2) return [];
      const from = Math.max(w.down ? w.y : w.x, w.down ? R.y : R.x) + 14, to = Math.min(w.down ? w.y + w.h : w.x + w.w, w.down ? R.y + R.h : R.x + R.w) - 14 - WINDOW_W;
      return Array.from({ length: Math.max(0, Math.floor((to - from) / 10) + 1) }, (_, i) => {
        const at = from + i * 10, over = (a: number, len: number) => Math.max(0, Math.min(a + len, at + WINDOW_W) - Math.max(a, at));
        const hidden = tall.reduce((n, r) => {
          const touch = w.down ? (w.high ? r.x - R.x < 25 : R.x + R.w - r.x - r.w < 25) : (w.high ? r.y - R.y < 25 : R.y + R.h - r.y - r.h < 25);
          return n + (touch ? (w.down ? over(r.y, r.h) : over(r.x, r.w)) : 0);
        }, 0);
        const a = air?.rect, same = a && w.down === (air.turn !== 0) && (!w.down || Math.abs(a.x + a.w / 2 - w.x - w.w / 2) < 30) && (w.down ? over(a.y, a.h) : over(a.x, a.w)) > 0;
        return { wall: w, at, room: R, cost: (same ? 900 : 0) + hidden * 10 + Math.abs(at - (from + to) / 2) / 10 - (w.down ? 0 : 3) };
      });
    }).sort((a, b) => a.cost - b.cost);
    return spots.length ? [{ wall: spots[0].wall, at: spots[0].at, room: R }] : [];
  });
}
