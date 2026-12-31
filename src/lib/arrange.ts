// 놓을 수 있는 살림이 정해진 뒤, 사진에서 많이 본 자리로 다시 놓아 본다. 놓는 개수는 바꾸지 않는다.
// 직접 본 원룸 광고 사진에서 침대는 창 옆 구석에 긴 쪽을 벽에 붙인 집이, 책상과 옷장은 한 줄로 이은 집이, TV는 침대 건너편에 둔 집이 가장 많았다.
import { autoPlace, body, doorZone, frontZone, hit, inside, reachable, sideZones, type Item, type Placed, type Rect, type Room } from './layout.ts';

type Turn = Placed['turn'];
const LIMIT = 120; // 한 자리에서 나머지를 놓아 볼 때 보는 배치 수

/** 그 자리에 둘 수 있으면 비워 둘 자리까지 붙여서 돌려준다. */
function put(room: Room, set: Placed[], it: Item, x: number, y: number, turn: Turn): Placed | null {
  const rect = body(it, x, y, turn), clear = (z: Rect) => inside(z, room) && !set.some((p) => hit(z, p.rect));
  if (!inside(rect, room) || hit(rect, doorZone(room)) || set.some((p) => hit(rect, p.rect) || p.zones.some((z) => hit(rect, z)))) return null;
  const f = frontZone(it, rect, turn), side = it.side ? sideZones(it, rect, turn).find(clear) : null;
  if ((f && !clear(f)) || (it.side && !side)) return null;
  return { id: it.id, rect, turn, zones: [f, side].filter((z) => !!z) };
}
/** 한 벽에 차례대로 붙여 놓는다. end면 벽의 끝(아래나 오른쪽)에 맞춘다. */
function line(room: Room, set: Placed[], row: Item[], turn: Turn, end: boolean): Placed[] | null {
  const flat = turn % 2 === 0, from = flat ? 0 : turn === 1 ? room.notch?.h ?? 0 : 0, to = flat ? room.w : turn === 3 ? doorZone(room).y : room.h, out: Placed[] = [];
  let at = end ? to - row.reduce((s, i) => s + i.w, 0) : from;
  if (at < from) return null;
  for (const it of row) {
    const p = put(room, [...set, ...out], it, flat ? at : turn === 1 ? room.w - it.d : 0, flat ? (turn === 2 ? room.h - it.d : 0) : at, turn);
    if (!p) return null;
    out.push(p); at += it.w;
  }
  return out;
}

/** 창이 있는 위쪽 벽의 구석에 침대를 두고 나머지를 맞춰 본다. 맞는 것이 없으면 받은 자리를 그대로 돌려준다. */
export function arrange(room: Room, items: Item[], placed: Placed[]): Placed[] {
  const bed = items.find((i) => i.id === 'bed');
  if (!bed) return placed;
  const fixed = room.fixed ?? [], top = room.w - (room.notch?.w ?? 0), pick = (ids: string[]) => ids.flatMap((id) => items.filter((i) => i.id === id));
  // 침대 자리와, 그 침대의 긴 쪽이 마주 보는 벽
  const beds: [x: number, turn: Turn, facing: Turn, foot: Turn][] = [[top - bed.w, 0, 3, 2], [0, 0, 1, 2], [0, 3, 2, 1], [top - bed.d, 1, 2, 3]];
  const rows = [['desk', 'wardrobe'], ['wardrobe', 'desk']], finish = (set: Placed[]): Placed[] | null => {
    const rest = items.filter((i) => !set.some((p) => p.id === i.id));
    if (!rest.length) return reachable(room, [...fixed, ...set]) ? set : null;
    const r = autoPlace({ ...room, fixed: [...fixed, ...set] }, rest, { limit: LIMIT, passes: 2 });
    return r.all ? [...set, ...r.placed] : null;
  };
  let bare: Placed[] | null = null;
  for (const [x, turn, facing, foot] of beds) {
    const b = put(room, fixed, bed, x, 0, turn);
    if (!b) continue;
    for (const wall of [facing, foot]) for (const ids of rows) for (const end of [false, true]) {
      const row = pick(ids), all = [...fixed, b], set = row.length ? line(room, all, row, wall, end) : [];
      if (!set) continue;
      const tv = pick(['tv']), with_ = tv.length && (line(room, all, end ? [...tv, ...row] : [...row, ...tv], wall, end) ?? line(room, [...all, ...set], tv, facing, !end) ?? line(room, [...all, ...set], tv, foot, true));
      const got = (with_ && finish([b, ...(with_.length > 1 || !row.length ? with_ : [...set, ...with_])])) || finish([b, ...set]);
      if (got) return got;
    }
    bare ??= finish([b]);
  }
  return bare ?? placed;
}
