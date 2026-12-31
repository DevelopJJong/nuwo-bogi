// 집 한 채. 방, 거실 겸 주방, 화장실로 나누고 방마다 layout.ts의 계산으로 놓는다. 좌표는 집 전체의 왼쪽 위에서 잰 cm다.
import { arrange } from './arrange.ts';
import { area, autoPlace, body, frontZone, hit, inside, unreached, type Item, type Placed, type Rect, type Room } from './layout.ts';
import { floorSpot, judge, zonesOf, type Issue } from './judge.ts';
import { counterTurn } from './walls.ts';
import { roomOf, type Shape } from './rooms.ts';
import { DROP_ORDER, hopeless, pinned, solve, type Solved } from './solve.ts';

export const KINDS = { 1: '원룸', 2: '투룸', 3: '쓰리룸' } as const;
export type Kind = keyof typeof KINDS;
export const SPLIT = '분리형 원룸';
export const kindName = (kind: Kind, split?: boolean) => (split ? SPLIT : KINDS[kind]);
/** nook은 원룸 싱크대 끝의 냉장고 자리 */
export type SpaceId = 'r1' | 'r2' | 'r3' | 'living' | 'balcony' | 'nook';
/** 살림을 놓는 곳 */
export type Space = { id: SpaceId; name: string; x: number; y: number; room: Room };
/** 살림을 놓지 않고 그리기만 하는 곳 */
export type Wet = Rect & { id: 'bath' | 'kitchen' | 'entry'; name: string };
/** 벽이 끊긴 곳. down이면 세로로 난 문. swing이면 문짝이 열리는 자리도 그린다. out이면 현관문, glass면 베란다로 나가는 미닫이 유리문, slide면 옆으로 미는 방문 */
export type Door = { x: number; y: number; len: number; down?: boolean; swing?: boolean; out?: boolean; glass?: boolean; slide?: boolean };
/** built: 싱크대 아래에 세탁기가 들어 있는지 */
export type Home = { w: number; h: number; spaces: Space[]; wet: Wet[]; counter: Rect | null; doors: Door[]; built?: boolean };
/** 계약 기록에 없어 사용자가 고르는 것. balcony: 베란다 깊이(cm), 0이면 없음. built: 세탁기가 든 싱크대의 가로(cm), 0이면 없음. cool: 원룸에서 냉장고를 싱크대 끝에 놓아 볼지 */
export type Extra = { balcony: number; built: number; cool?: boolean };
const NONE: Extra = { balcony: 0, built: 0 };

export type Dim = { w: number; h: number };
/** 집을 이루는 치수(cm). 원룸에서는 living을 쓰지 않고, 분리형 원룸에서는 living이 주방이다. sink: 싱크대 가로 */
export type Dims = { rooms: Dim[]; living: Dim; bath: Dim; sink: number };
/** 어림한 몫(㎡). data/assumptions.json의 homes */
export type Shares = { 1: { bath: number; sink: number; entry: number }; 2: { bath: number; sink_cm: number }; 3: { bath: number; sink_cm: number }; split: { part: number; least: number; bath: number; bath_h: number; sink_cm: number } };

const GLASS = 160, LEAST_BATH = 110; // 베란다 유리문 폭, 줄여도 남길 화장실 폭
const DOOR = 80, BATH_DOOR = 70, COUNTER = 60, STAND = 60; // STAND는 data/assumptions.json의 fixtures.sink.front와 같다
const side = (room: Room, area: number) => (Math.abs(area / room.w - 145) <= Math.abs(area / room.h - 145) ? 'below' : 'left');

const NOOK = 62, NOOK_M2 = 0.9, NOOK_FROM = 20; // 냉장고 자리의 폭, 그만큼 넓히는 주방(㎡), 냉장고 자리를 두는 가장 작은 전용면적
const LANE = 130; // 싱크대 앞으로 지나갈 폭이 나오는 깊이

/** 원룸: 살림 놓는 방 하나와, 그 옆에 붙은 현관, 주방, 화장실. 방과 주방 사이는 문 없이 트여 있다.
 *  lane이면 현관에서 싱크대를 따라 들어오는 복도 주방이다. nook이면 싱크대 끝에 냉장고 자리를 둔다. */
function studio(main: Room, wet: { deep: number; bath: number; kitchen: number; entry: number }, at: 'below' | 'left', sink: number, lane = false, nook = false): Home {
  const { deep } = wet, r1: Space = { id: 'r1', name: '방', x: at === 'left' ? deep : 0, y: 0, room: main };
  /** 방에 붙은 줄에서 from부터 len만큼, 바깥벽에서 out만큼 떨어져 폭 wide인 칸 */
  const strip = (from: number, len: number, out = 0, wide = deep): Rect => at === 'below'
    ? { x: from, y: main.h + deep - out - wide, w: len, h: wide } : { x: out, y: main.h - from - len, w: wide, h: len };
  const cell = (id: Wet['id'], name: string, r: Rect): Wet => ({ id, name, ...r }), end = wet.entry + wet.kitchen, c = Math.min(COUNTER, deep - 50);
  const size = at === 'below' ? { w: Math.max(main.w, end + wet.bath), h: main.h + deep } : { w: main.w + deep, h: Math.max(main.h, end + wet.bath) };
  const bath = cell('bath', '화장실', strip(end, wet.bath)), toRoom: Door = at === 'below' ? { x: 0, y: main.h, len: DOOR } : { x: deep, y: main.h - DOOR, len: DOOR, down: true };
  const toBath: Door = at === 'below' ? { x: end, y: main.h + 5, len: Math.min(BATH_DOOR, deep - 10), down: true } : { x: deep - 5 - Math.min(BATH_DOOR, deep - 10), y: main.h - end, len: Math.min(BATH_DOOR, deep - 10) };
  if (lane) {
    const side = nook ? NOOK : 0, long = Math.min(sink, end - side), gap = deep - c;
    const front: Door = at === 'below' ? { x: 0, y: main.h + 4, len: Math.min(DOOR, gap - 8), down: true, out: true } : { x: c + 4, y: main.h, len: Math.min(DOOR, gap - 8), out: true };
    return { ...size, spaces: [r1, ...(nook ? [{ id: 'nook' as const, name: '주방', x: strip(end - NOOK, NOOK).x, y: strip(end - NOOK, NOOK).y, room: { w: strip(0, NOOK).w, h: strip(0, NOOK).h } }] : [])],
      wet: [cell('entry', '현관', strip(0, DOOR, c, gap)), cell('kitchen', '주방', strip(DOOR, end - DOOR)), cell('kitchen', '', strip(0, DOOR, 0, c)), bath], counter: strip(end - side - long, long, 0, c), doors: [toRoom, front, toBath] };
  }
  const long = Math.min(sink, end - DOOR);
  return { ...size, spaces: [r1], wet: [cell('entry', '현관', strip(0, wet.entry)), cell('kitchen', '주방', strip(wet.entry, wet.kitchen)), bath], counter: strip(end - long, long, 0, c),
    doors: [toRoom, at === 'below' ? { x: 4, y: main.h + deep, len: Math.min(DOOR, wet.entry - 8), out: true } : { x: 4, y: main.h, len: Math.min(DOOR, deep - 8), out: true }, toBath] };
}

/** 투룸, 쓰리룸: 위쪽에 방이 나란히 있고 아래쪽에 거실 겸 주방과 화장실이 있는 모양. 방이 하나면 분리형 원룸이고 아래쪽은 주방이다. */
function flat({ rooms, living, bath, sink }: Dims): Home {
  const top = Math.max(...rooms.map((r) => r.h)), spaces: Space[] = [], doors: Door[] = [], fixed: Placed[] = [];
  let x = 0;
  rooms.forEach((r, i) => {
    const id = `r${i + 1}` as SpaceId, at = Math.max(0, Math.min(x, living.w - DOOR));
    spaces.push({ id, name: rooms.length > 1 ? `방 ${i + 1}` : '방', x, y: top - r.h, room: { w: r.w, h: r.h } });
    // 분리형 원룸은 미닫이문이 많았다. 투룸과 쓰리룸은 여닫이문으로 그린다
    doors.push({ x, y: top, len: DOOR, ...(rooms.length > 1 ? { swing: true } : { slide: true }) });
    fixed.push({ id: `to-${id}`, turn: 0, rect: { x: at, y: 0, w: DOOR, h: 0 }, zones: [{ x: at, y: 0, w: DOOR, h: 50 }] });
    x += r.w;
  });
  const s = Math.max(0, Math.min(sink, living.w - DOOR)), counter = { x: living.w - s, y: living.h - COUNTER, w: s, h: COUNTER };
  fixed.push({ id: 'to-bath', turn: 1, rect: { x: living.w, y: 5, w: 0, h: BATH_DOOR }, zones: [{ x: living.w - 50, y: 5, w: 50, h: BATH_DOOR }] });
  if (s) fixed.push({ id: 'sink', turn: 2, rect: counter, zones: [{ x: counter.x, y: Math.max(0, counter.y - STAND), w: s, h: Math.min(STAND, counter.y) }] });
  spaces.push({ id: 'living', name: rooms.length > 1 ? '거실 겸 주방' : '주방', x: 0, y: top, room: { w: living.w, h: living.h, fixed } });
  doors.push({ x: living.w, y: top + 5, len: BATH_DOOR, down: true }, { x: 0, y: top + living.h, len: DOOR, swing: true, out: true });
  return {
    w: Math.max(x, living.w + bath.w), h: top + Math.max(living.h, bath.h), spaces, doors, counter: s ? { ...counter, y: counter.y + top } : null,
    wet: [{ id: 'bath', name: '화장실', x: living.w, y: top, w: bath.w, h: bath.h }],
  };
}

/** 전용면적(㎡)을 나눠 그린 치수. 실제 도면이 아니라 넓이만 맞춘 어림이다. */
export function dimsOf(kind: Kind, shape: Shape, m2: number, shares: Shares, split = false): Dims {
  if (kind === 1 && split) {
    // 욕실은 집이 커져도 거의 그대로라 크기를 정해 두고, 나머지 폭을 주방이 쓴다
    const { part, least, bath, bath_h, sink_cm } = shares.split, kitchen = Math.max(least, m2 * part), w = Math.round(Math.sqrt((m2 * 1e4) / (shape === 'long' ? 1.9 : 1.45)));
    const b = Math.round((bath * 1e4) / bath_h), k = w - b;
    return { rooms: [{ w, h: Math.round(((m2 - bath - kitchen) * 1e4) / w) }], living: { w: k, h: Math.round((kitchen * 1e4) / k) }, bath: { w: b, h: bath_h }, sink: sink_cm };
  }
  if (kind === 1) {
    const s = shares[1], room = roomOf(shape === 'ell' ? 'box' : shape, m2 - s.bath - s.sink - s.entry), wet = wetOf(room, s);
    const b = Math.round(wet.bath), d = Math.round(wet.deep);
    return { rooms: [{ w: room.w, h: room.h }], living: { w: 300, h: 250 }, bath: side(room, total(s)) === 'below' ? { w: b, h: d } : { w: d, h: b }, sink: 150 };
  }
  const cm2 = m2 * 1e4, h = Math.sqrt(cm2 / (shape === 'long' ? 1.7 : 1.25)), w = cm2 / h, up = Math.round(h * 0.55), low = Math.round(h - up);
  const parts = kind === 2 ? [0.55, 0.45] : [0.38, 0.31, 0.31], bath = Math.round((shares[kind].bath * 1e4) / low);
  return { rooms: parts.map((p) => ({ w: Math.round(w * p), h: up })), living: { w: Math.round(w - bath), h: low }, bath: { w: bath, h: low }, sink: shares[kind].sink_cm };
}
const total = (s: Shares[1]) => (s.bath + s.sink + s.entry) * 1e4;
/** need: 싱크대와 냉장고가 들어갈 길이. 모자라면 화장실을 조금 줄인다. */
function wetOf(room: Room, s: Shares[1], need = 0, at: 'below' | 'left' = side(room, total(s))) {
  const all = at === 'below' ? room.w : room.h, deep = Math.round(total(s) / all), part = (m2: number) => Math.round((m2 * 1e4) / deep), lane = need > 0 && deep >= LANE;
  const bath = Math.min(part(s.bath), Math.max(LEAST_BATH, all - need - (need && !lane ? DOOR : 0))), entry = lane ? DOOR : all - part(s.bath) - part(s.sink);
  return { deep, bath, kitchen: all - bath - entry, entry, lane, at };
}

/** 계약 기록으로 구한 전용면적을 집으로 그린다. */
export function homeOf(kind: Kind, shape: Shape, m2: number, shares: Shares, split = false, { balcony, built, cool } = NONE): Home {
  if (kind !== 1 || split) { const d = dimsOf(kind, shape, m2, shares, split); return dress(flat({ ...d, sink: Math.max(d.sink, built) }), balcony, built); }
  const s = shares[1], rest = (x: Shares[1]) => roomOf(shape, Math.round((m2 - x.bath - x.sink - x.entry) * 10) / 10);
  if (cool && built && m2 >= NOOK_FROM) {
    // 냉장고를 방에서 빼는 만큼 주방을 넓힌다. 싱크대 옆으로 벽이 모자라면 냉장고는 방에 놓는다
    const wide = { ...s, sink: s.sink + NOOK_M2 }, main = rest(wide), far = (w: { deep: number }) => Math.abs(w.deep - 145);
    const wet = (['below', 'left'] as const).filter((at) => (at === 'below' ? main.w : main.h) - built - NOOK >= LEAST_BATH).map((at) => wetOf(main, wide, built + NOOK, at)).filter((w) => w.lane && w.deep < 210).sort((a, b) => far(a) - far(b))[0];
    if (wet) return dress(studio(main, wet, wet.at, built, true, true), balcony, built);
  }
  const main = rest(s), wet = wetOf(main, s, built);
  return dress(studio(main, wet, wet.at, Math.max(90, built), wet.lane), balcony, built);
}
/** 줄자로 잰 치수를 집으로 그린다. */
export function homeFrom(d: Dims, split = false, { balcony, built } = NONE): Home {
  if (d.rooms.length > 1 || split) return dress(flat(d), balcony, built);
  const main: Room = { ...d.rooms[0] }, at = side(main, d.bath.w * d.bath.h + 2.3e4), [bath, deep] = at === 'below' ? [d.bath.w, d.bath.h] : [d.bath.h, d.bath.w];
  const rest = Math.max(170, (at === 'below' ? main.w : main.h) - bath), entry = Math.max(DOOR, Math.round(rest * 0.45));
  const lane = !!built && deep >= LANE;
  return dress(studio(main, { deep: Math.max(deep, 100), bath, entry: lane ? DOOR : entry, kitchen: rest - (lane ? DOOR : entry) }, at, d.sink, lane), balcony, built);
}
/** 싱크대에 세탁기를 넣고, 방 1의 위쪽 벽 너머에 베란다를 붙인다. 베란다는 전용면적에 들지 않아 방 크기는 그대로다. */
function dress(home: Home, deep: number, built: number): Home {
  const h: Home = built && home.counter ? { ...home, built: true } : home;
  if (!deep) return h;
  const r1 = h.spaces[0], w = r1.room.w - (r1.room.notch?.w ?? 0), up = Math.max(0, deep - r1.y), y = r1.y + up, down = <T extends { y: number }>(o: T): T => ({ ...o, y: o.y + up });
  const gate: Placed = { id: 'to-balcony', turn: 0, rect: { x: 0, y: 0, w: DOOR, h: 0 }, zones: [{ x: 0, y: 0, w: DOOR, h: 50 }] };
  const spaces = h.spaces.map((s) => down(s === r1 ? { ...s, room: { ...s.room, fixed: [...(s.room.fixed ?? []), gate] } } : s));
  return {
    ...h, h: h.h + up, counter: h.counter && down(h.counter), wet: h.wet.map(down), doors: [...h.doors.map(down), { x: r1.x, y, len: Math.min(GLASS, w - 10), glass: true }],
    spaces: [...spaces, { id: 'balcony', name: '베란다', x: r1.x, y: y - deep, room: { w, h: deep } }],
  };
}
/** 베란다와 냉장고 자리를 뺀 방들 */
export const roomsOf = (h: Home) => h.spaces.filter((s) => s.id !== 'balcony' && s.id !== 'nook');
/** 싱크대 끝 냉장고 자리에 놓은 모습. 자리가 없거나 제품이 더 크면 null */
export function inNook(home: Home, it: Item): Placed | null {
  const s = home.spaces.find((x) => x.id === 'nook');
  if (!s || !home.counter) return null;
  const turn = counterTurn(home.counter), r = body(it, 0, 0, turn), flat = turn === 2, rect = flat ? { ...r, x: s.x + (s.room.w - r.w) / 2, y: s.y + s.room.h - r.h } : { ...r, x: s.x, y: s.y + (s.room.h - r.h) / 2 }, z = frontZone(it, rect, turn), zones = z ? [z] : [];
  return [rect, ...zones].every((x) => inside(shift(x, -s.x, -s.y), s.room)) ? { id: it.id, turn, rect, zones } : null;
}
export const kindOf = (h: Home) => Math.max(1, roomsOf(h).length - 1) as Kind;
export const isSplit = (h: Home) => roomsOf(h).length === 2;
/** 살림을 놓을 수 있는 바닥(㎡) */
export const floorArea = (h: Home) => Math.round(roomsOf(h).reduce((s, x) => s + spaceArea(x), 0) * 10) / 10;
export const spaceArea = (s: Space) => area(s.room) - (s.room.fixed ?? []).reduce((a, p) => a + p.rect.w * p.rect.h, 0) / 1e4;

// 자리 찾기 ----------------------------------------------------------------
const shift = (r: Rect, x: number, y: number): Rect => ({ ...r, x: r.x + x, y: r.y + y });
const to = (p: Placed, x: number, y: number): Placed => ({ ...p, rect: shift(p.rect, x, y), zones: p.zones.map((z) => shift(z, x, y)) });
const local = (s: Space, p: Placed) => to(p, -s.x, -s.y), global = (s: Space, p: Placed) => to(p, s.x, s.y);

/** 살림 한가운데가 있는 곳. 벽 위나 화장실에 걸치면 가장 가까운 곳 */
export function spaceOf(home: Home, r: Rect): Space {
  const x = r.x + r.w / 2, y = r.y + r.h / 2;
  const far = (s: Space) => Math.hypot(Math.max(s.x - x, 0, x - s.x - s.room.w), Math.max(s.y - y, 0, y - s.y - s.room.h));
  return home.spaces.reduce((a, b) => (far(b) < far(a) ? b : a));
}
/** 벽을 넘지 않게 그 방 안으로 당긴다. */
export function fitIn(p: Placed, home: Home): Placed {
  const s = spaceOf(home, p.rect), put = (v: number, from: number, len: number, size: number) => Math.round(Math.min(Math.max(v, from), from + Math.max(len - size, 0)));
  return { ...p, rect: { ...p.rect, x: put(p.rect.x, s.x, s.room.w, p.rect.w), y: put(p.rect.y, s.y, s.room.h, p.rect.h) } };
}

/** 방이 여럿일 때 먼저 놓아 볼 곳. 앞에서부터 자리가 없으면 다음 곳을 본다. */
const WANT: Record<string, SpaceId[]> = {
  bed: ['r1', 'r2', 'r3'], wardrobe: ['r2', 'r1', 'r3'], desk: ['r3', 'r2', 'r1'], fridge: ['living'], washer: ['balcony', 'living', 'r2'], sofa: ['living'], tv: ['living', 'r1'],
  table: ['living'], micro: ['living'], shelf: ['r3', 'r2'], rack: ['balcony', 'living', 'r3', 'r2'], hanger: ['r2', 'r1', 'r3'], drawer: ['r2', 'r1', 'r3'], gap: ['living'],
};
const IN_KITCHEN = ['fridge', 'washer', 'micro', 'gap'];
const wants = (id: string, home: Home): SpaceId[] => {
  const have = home.spaces.map((s) => s.id);
  // 분리형 원룸의 주방에는 주방에서 쓰는 것만 먼저 놓아 본다
  const out: SpaceId[] = have.includes('balcony') && WANT[id]?.[0] === 'balcony' ? ['balcony'] : [];
  if (isSplit(home)) return [...out, ...(IN_KITCHEN.includes(id) ? ['living', 'r1'] : ['r1', 'living']) as SpaceId[]];
  return [...new Set([...(WANT[id] ?? ['living']), 'living', 'r3', 'r2', 'r1'] as SpaceId[])].filter((s) => have.includes(s));
};
const MORE = 1500; // 다른 방에 옮겨 볼 때 보는 배치 수

/** 붙박이를 뺀 방. 문 앞이 막혀 갈 수 없는 붙박이는 자리만 차지한 것으로 본다. */
function readyRooms(home: Home, items: Item[]): Space[] {
  const pins = items.filter((i) => i.pin).map((i) => ({ i, p: fitIn(pinned(i), home) }));
  return home.spaces.map((s) => {
    const own = pins.filter(({ p }) => spaceOf(home, p.rect) === s).map(({ i, p }) => { const l = local(s, p); return { ...l, zones: zonesOf(l, i, s.room, []) }; });
    if (!own.length) return s;
    const fixed = [...(s.room.fixed ?? []), ...own].map((f, _, all) => ({ ...f, zones: f.zones.filter((z) => !all.some((o) => o.id !== f.id && z.x < o.rect.x + o.rect.w && o.rect.x < z.x + z.w && z.y < o.rect.y + o.rect.h && o.rect.y < z.y + z.h)) }));
    const lost = unreached(s.room, fixed);
    return { ...s, room: { ...s.room, fixed: fixed.map((f) => (lost.includes(f.id) ? { ...f, zones: [] } : f)) } };
  });
}

export function solveHome(home: Home, items: Item[]): Solved {
  const cool = items.find((i) => i.id === 'fridge'), cold = cool && inNook(home, cool);
  const rooms = readyRooms(home, items).filter((s) => s.id !== 'nook'), pins = items.filter((i) => i.pin).map((i) => fitIn(pinned(i), home)), free = items.filter((i) => !i.pin && !(cold && i === cool));
  const inRoom = new Map(rooms.map((s) => [s.id, free.filter((i) => rooms.length === 1 || wants(i.id, home)[0] === s.id)]));
  const got = new Map(rooms.map((s) => [s.id, solve(s.room, inRoom.get(s.id)!)]));
  // 자리가 모자란 것은 다른 방에 넣어 본다. 없으면 아쉬운 것부터
  const order = [...DROP_ORDER].reverse(), rank = (id: string) => { const n = order.indexOf(id); return n < 0 ? order.length : n; };
  const left: string[] = [];
  for (const id of rooms.flatMap((s) => got.get(s.id)!.left).sort((a, b) => rank(a) - rank(b))) {
    const it = free.find((i) => i.id === id)!;
    const put = rooms.length > 1 && wants(id, home).slice(1).some((to) => {
      const s = rooms.find((r) => r.id === to)!, now = got.get(to)!, list = [...inRoom.get(to)!.filter((i) => now.placed.some((p) => p.id === i.id)), it];
      if (hopeless(s.room, list)) return false;
      const r = autoPlace(s.room, list, { limit: MORE });
      if (!r.all) return false;
      got.set(to, { placed: arrange(s.room, list, r.placed), left: [] }); inRoom.set(to, list);
      return true;
    });
    if (!put) left.push(id);
  }
  return { placed: [...pins, ...(cold ? [cold] : []), ...rooms.flatMap((s) => got.get(s.id)!.placed.map((p) => global(s, p)))], left: items.filter((i) => left.includes(i.id)).map((i) => i.id) };
}

// 판정 --------------------------------------------------------------------
const inSpace = (home: Home, s: Space, placed: Placed[]) => placed.filter((p) => spaceOf(home, p.rect) === s).map((p) => local(s, p));
/** 냉장고 자리는 방이 아니라 주방 한쪽이라, 겹치거나 삐져나온 것과 문을 열 자리만 본다. */
function judgeNook(s: Space, here: Placed[], items: Item[]): Issue[] {
  return here.flatMap((p, i): Issue[] => {
    const it = items.find((x) => x.id === p.id), z = it && frontZone(it, p.rect, p.turn), by = here.slice(i + 1).filter((o) => hit(p.rect, o.rect)).map((o): Issue => ({ kind: 'overlap', ids: [p.id, o.id] }));
    if (by.length) return by;
    if (!inside(p.rect, s.room)) return [{ kind: 'wall', ids: [p.id] }];
    return z && !inside(z, s.room) ? [{ kind: 'front', ids: [p.id] }] : [];
  });
}
export const judgeHome = (home: Home, placed: Placed[], items: Item[]): Issue[] => home.spaces.flatMap((s) => (s.id === 'nook' ? judgeNook(s, inSpace(home, s, placed), items) : judge(s.room, inSpace(home, s, placed), items)));

/** 살림마다 비워 둘 자리 */
export function zonesHome(home: Home, placed: Placed[], items: Item[]): Record<string, Rect[]> {
  return Object.fromEntries(home.spaces.flatMap((s) => {
    const here = inSpace(home, s, placed);
    return here.flatMap((p) => { const it = items.find((i) => i.id === p.id); return it ? [[p.id, zonesOf(p, it, s.room, [...here, ...(s.room.fixed ?? [])]).map((z) => shift(z, s.x, s.y))]] : []; });
  }));
}
export function floorSpotHome(home: Home, placed: Placed[], tall: number): Rect | null {
  for (const s of roomsOf(home)) { const r = floorSpot(s.room, inSpace(home, s, placed), tall); if (r) return shift(r, s.x, s.y); }
  return null;
}
/** 겹친 곳을 칠할 때 쓰는, 살림이나 싱크대의 자리 */
export const rectOf = (home: Home, placed: Placed[], id: string): Rect | null => placed.find((p) => p.id === id)?.rect ?? (id === 'sink' ? home.counter : null);
/** 새 붙박이를 놓을 빈 벽. 방 1 위쪽 벽의 오른쪽 끝부터 찾는다. 빈 곳이 없으면 그 끝에 둔다. */
export function wallSpot(home: Home, it: Item, others: Placed[]): { x: number; y: number; turn: Placed['turn'] } {
  for (const s of home.spaces.filter((x) => x.id !== 'nook')) {
    const { w, h, notch } = s.room, here = [...inSpace(home, s, others), ...(s.room.fixed ?? [])], door = { x: 0, y: h - DOOR, w: DOOR, h: DOOR };
    for (const turn of [0, 1, 3, 2] as const) {
      const r = body(it, 0, 0, turn), flat = turn % 2 === 0, from = notch && turn === 1 ? notch.h : 0, end = (flat ? w - r.w : h - r.h) - (notch && turn === 0 ? notch.w : 0);
      for (let at = flat ? end : from; flat ? at >= 0 : at <= end; at += flat ? -10 : 10) {
        const p = { ...r, x: flat ? at : turn === 1 ? w - r.w : 0, y: flat ? (turn === 0 ? 0 : h - r.h) : at };
        const bump = (o: Rect) => p.x < o.x + o.w && o.x < p.x + p.w && p.y < o.y + o.h && o.y < p.y + p.h;
        if (p.x >= 0 && p.y >= 0 && !bump(door) && !here.some((o) => bump(o.rect) || o.zones.some(bump))) return { x: p.x + s.x, y: p.y + s.y, turn };
      }
    }
  }
  const { rect } = center(home, it, 'r1');
  return { x: rect.x, y: rect.y, turn: 0 };
}
/** 그 방 가운데에 놓은 모습 */
export function center(home: Home, it: Item, to: SpaceId): Placed {
  const cold = to === 'nook' && inNook(home, it);
  if (cold) return cold;
  const s = home.spaces.find((x) => x.id === to) ?? home.spaces[0], r = body(it, 0, 0, 0);
  return fitIn({ id: it.id, turn: 0, zones: [], rect: { ...r, x: s.x + (s.room.w - r.w) / 2, y: s.y + (s.room.h - r.h) / 2 } }, home);
}

export type Tag = { id: string; name: string; x: number; y: number };
/** 방 이름을 적을 자리. 살림에 가리지 않는 바닥을 고르고, 없으면 적지 않는다. */
export function tagsOf(home: Home, placed: Placed[]): Tag[] {
  // 싱크대 아래 세탁기는 싱크대 앞에 적는다. 놓는 살림이 아니라 그 집에 있는 것이다
  const c = home.built ? home.counter : null, wash = c && (c.h > c.w ? { x: c.x + c.w + 20, y: c.y + c.h - (c.h - 30) } : { x: c.x + 30, y: c.y - 11 });
  const wet = [...(wash ? [{ id: 'washer', name: '세탁기', ...wash }] : []), ...home.wet.filter((w) => w.name).map((w) => ({ id: w.id, name: w.name, x: w.x + w.w / 2, y: w.id === 'kitchen' ? w.y + w.h * 0.28 : w.y + w.h / 2 }))];
  if (roomsOf(home).length === 1) return [...wet, ...home.spaces.slice(1).filter((s) => s.id !== 'nook').map((s) => ({ id: s.id, name: s.name, x: s.x + s.room.w / 2, y: s.y + s.room.h * 0.22 }))];
  const taken = [...placed.map((p) => p.rect), ...(home.counter ? [home.counter] : []), ...(wash ? [{ x: wash.x - home.w * 0.07, y: wash.y - 10, w: home.w * 0.14, h: 20 }] : [])];
  return [...wet, ...home.spaces.flatMap((s) => {
    const w = home.w * (s.id === 'living' ? 0.2 : 0.09), h = home.w * 0.045; // 휴대폰에서 글자가 차지하는 크기
    for (let y = s.y + s.room.h - h - 8; y >= s.y + 8; y -= 10) for (let x = s.x + DOOR + 6; x + w <= s.x + s.room.w; x += 10)
      if (!taken.some((o) => x < o.x + o.w && o.x < x + w && y < o.y + o.h && o.y < y + h)) return [{ id: s.id, name: s.name, x: x + w / 2, y: y + h / 2 }];
    return [];
  })];
}
