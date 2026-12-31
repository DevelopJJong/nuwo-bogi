// 살림을 입체로 만든다. 단위 cm. 등이 z=0 벽에 닿고 앞이 +z를 본다. 가로 w, 깊이 d, 높이 h는 제품의 실제 크기다.
// 다리, 손잡이, 판의 두께는 그대로 두고 몸통만 크기에 맞춰 늘린다.
import { Group, SphereGeometry, type Mesh, type Object3D } from 'three';
import { drum } from '@/lib/doors.ts';
import { C, from, leaf, times, type Kit, type Size } from './kit.ts';
import { drawer, gap, hanger } from './extras.ts';
import { circle, loft, plate, type P2, type P3 } from './shapes.ts';

const LINE = '#b4b9bc';
const legs = (k: Kit, w: number, d: number, h: number, inset: number, r: number, color: string) =>
  [[inset, inset], [w - inset, inset], [inset, d - inset], [w - inset, d - inset]].map(([x, z]) => k.rod(r * 0.7, h, x, 0, z, color, r));

/** 침대 높이가 60cm를 넘으면 머리판 높이로 보고, 아니면 매트리스를 받치는 높이로 본다. */
export const bedTop = (h: number, mattress: number) => (h > 60 ? 30 : h) + mattress;
function bed(k: Kit, { w, d, h }: Size, thick: number) {
  const board = h > 60, head = board ? 4 : 0, base = board ? 30 : h, top = base + thick, two = w >= 135, pw = two ? w * 0.42 : Math.min(60, w * 0.62), long = d - head, slats = Math.round(long / 15);
  const wood = () => [k.slab('z', w, h - 6, 4, 0, 6, 0, C.beech, 3, 0.8), k.box(w, 10, 3, 0, base - 9, d - 3, C.beech, 0.8), k.box(3, 10, long, 0, base - 9, head, C.beech, 0.8), k.box(3, 10, long, w - 3, base - 9, head, C.beech, 0.8), k.box(w - 6, 2, long - 3, 3, base - 3, head, C.wood), ...legs(k, w, d, base - 9, 5, 2.8, C.oak)];
  // 각관 틀, 갈비살, 다리 아홉 개
  const iron = () => [k.box(w, 3, 3, 0, h - 3, 0, C.iron, 0.4), k.box(w, 3, 3, 0, h - 3, d - 3, C.iron, 0.4), k.box(3, 3, d, 0, h - 3, 0, C.iron, 0.4), k.box(3, 3, d, w - 3, h - 3, 0, C.iron, 0.4), k.box(3, 3, d, w / 2 - 1.5, h - 4, 0, C.iron), ...times(slats, (i) => k.box(w - 5, 1, 4, 2.5, h - 1.2, 5 + (i * (d - 14)) / (slats - 1), C.iron)),
    ...[2.4, w / 2, w - 2.4].flatMap((x) => [2.4, d / 2, d - 2.4].flatMap((z) => [k.rod(1.7, Math.max(h - 3, 1), x, 0, z, C.iron), k.rod(2.2, 2, x, 0, z, C.ink)]))];
  return [
    ...(board ? wood() : iron()),
    k.slab('y', w - 6, thick, long - 5, 3, base, head + 2, C.cream, 7, 3), ...[2.6, thick - 3.3].map((y) => k.slab('y', w - 5.4, 0.7, long - 4.4, 2.7, base + y, head + 1.7, '#b9ab95', 7, 0.3)),
    ...(two ? [w * 0.27, w * 0.73] : [w / 2]).map((x) => { const p = k.soft(pw, 13, 36, x - pw / 2, top - 1.5, head + 6, C.white, 6.4, { step: 4, puff: 2, seed: x }); p.rotation.x = 0.1; return p; }),
    k.soft(w - 1, thick + 2.5, d - 62, 0.5, base + 0.6, 61.6, C.blue, 6.5, { step: 8, puff: 1.4, crease: 1.9, seed: 2 }),
    k.soft(w - 0.4, thick * 0.86, 25, 0.2, top + 4 - thick * 0.86, 45, C.cream, 4, { step: 5, puff: 0.4, crease: 0.35, seed: 5 }),
  ];
}
/** 속이 빈 몸통. 문을 열면 안이 보인다. */
const hollow = (k: Kit, w: number, h: number, d: number, y: number, color: string, inner: string, t = 1.8) =>
  [k.box(w, h, t, 0, y, 0, inner), k.box(t, h, d, 0, y, 0, color), k.box(t, h, d, w - t, y, 0, color), k.box(w - t * 2, t, d, t, y, 0, color), k.box(w - t * 2, t, d, t, y + h - t, 0, color)];
/** 옷걸이에 걸린 옷 한 벌. 어깨에서 소매, 자락까지의 옆모습을 두께만큼 밀어낸다. */
const shirt = (k: Kit, x: number, y: number, z: number, len: number, wide: number, color: string, t = 3) => {
  const s = wide / 42, side: P2[] = [[-20.5, -7], [-4.6, 0], [4.6, 0], [20.5, -7], [21, -33], [16.7, -33.5], [17.4, -len / s], [-17.4, -len / s], [-16.7, -33], [-21, -33.5]];
  return [k.at(plate('x', side.map(([a, b]): P2 => [a * s, b * s]), t, 0.6), color, x, y - 5, z), k.box(0.4, 6, 0.4, x - 0.2, y - 5.5, z - 0.2, C.chrome)];
};
const DYE = ['#5f7488', '#f3f0e8', C.rust, C.moss, '#d8cbb3', '#3f4a57', '#c9d3da', '#a98467'];
const clothes = (k: Kit, x: number, w: number, y: number, z: number, wide: number, from = 0) => { const n = Math.max(2, Math.floor((w - 8) / 7)); return times(n, (i) => shirt(k, x + (w * (i + 0.7)) / (n + 0.4), y, z, Math.max(24, Math.min([82, 69, 75, 89, 63, 97, 71][(i + from) % 7], y - 34)), wide, DYE[(i + from) % 8], [3.4, 2.4, 3, 4, 2.6][i % 5])).flat(); };
/** 개어 둔 옷 더미 */
const pile = (k: Kit, x: number, y: number, z: number, w: number, d: number, colors: string[]) => colors.map((c, i) => k.box(w - i, 4, d - i, x + i / 2, y + i * 4, z + i / 2, c, 1.4));

function fridge(k: Kit, { w, d, h, doors = [] }: Size) {
  const cut = h > 95 ? h * 0.686 : h, front = d - 6.6, l = doors[0] ?? { hinge: 0, len: w, side: 1, slide: false }, q = w / 55.5, deep = d - 23, bins = (cut < h ? [0.2, 0.46, 0.72] : [0.2, 0.55]).map((v) => cut * v), shelves = [0.26, 0.45, 0.63].map((v) => cut * v + 5);
  // 문짝 한 장. 옆 홈 손잡이, 안쪽 패킹, 병 선반
  const door = (y: number, t: number) => [k.slab('z', w, t, 6.2, 0, y, front + 0.4, C.shell, 1.2, 0.9, 0.45), k.box(w - 5, t - 5, 0.8, 2.5, y + 2.5, front - 0.3, C.white), k.box(1.3, Math.min(t - 8, 62), 0.3, w - 2.6, t > 60 ? y + t - Math.min(t - 8, 62) - 5 : y + 4, d - 0.35, C.chrome, 0.12)];
  const bottle = (x: number, y: number, r: number, t: number, c: string) => [k.rod(r, t, x, y, front - 4.6, c), k.rod(r * 0.45, 3, x, y + t, front - 4.6, C.white)];
  return [...hollow(k, w - 0.6, h - 2, d - 6.4, 2, C.shell, C.white, 3), k.box(w - 6, 4, d - 11, 3, 0, 3, C.ink), ...(cut < h ? [k.box(w - 6, 4, d - 7, 2.7, cut - 2, 0, C.white)] : []), ...shelves.map((y) => k.box(w - 7, 0.8, deep, 3.2, y, 3, '#cfe4e4')),
    k.box(w - 9, cut * 0.19, deep - 1, 4.5, 6, 3, '#dcebec', 1.4), k.box(14 * q, 1.6, 1, w / 2 - 7 * q, cut * 0.19, deep + 2, C.white, 0.5), k.box(w * 0.5, 1, 6, w * 0.25, cut - 5.5, 8, '#fff6dd'),
    k.box(7.4 * q, 16, 7.4, 10 * q, shelves[0] + 0.8, deep - 9, C.white, 0.3), k.box(7.6 * q, 6, 7.6, 9.9 * q, shelves[0] + 4, deep - 9.1, '#6f9bc4', 0.3), k.box(17 * q, 6, 12, 27 * q, shelves[0] + 0.8, deep - 12, C.rust, 1.4), k.box(18 * q, 1.2, 13, 26.5 * q, shelves[0] + 6.8, deep - 12.5, C.white, 0.5),
    k.box(15 * q, 5.5, 11, 9 * q, shelves[1] + 0.8, deep - 11, '#d9a441', 1.4), k.box(15.8 * q, 1.2, 12, 8.6 * q, shelves[1] + 6.3, deep - 11.5, C.white, 0.5), k.box(20 * q, 3, 13, 29 * q, shelves[1] + 0.8, deep - 12, '#a9a294', 0.6), k.rod(4.8 * q, 10, 38 * q, shelves[2] + 0.8, deep - 6, '#7b9e87'), k.rod(5 * q, 6, 18 * q, shelves[2] + 0.8, deep - 7, '#e8e2d4', 7.4 * q),
    leaf(l, 0, front, [...door(4.5, cut - 5), ...(cut < h ? door(cut + 0.4, h - cut - 0.4) : []), ...bins.flatMap((y, i) => [k.box(w - 11, 6, 0.8, 5.5, y, front - 9, '#dfe9ea'), k.box(w - 11, 1, 8.6, 5.5, y, front - 9, '#dfe9ea'), ...bottle(w * 0.24, y + 1, 3.2, 14, [C.moss, '#c98a4b', C.white][i]), ...bottle(w * 0.44, y + 1, 2.8, 11, [C.white, C.rust, '#d9a441'][i]), ...(i ? [] : bottle(w * 0.66, y + 1, 3.6, 18, '#6f9bc4'))])])];
}
/** 세탁기 문. 가운데가 0, 0. 겉 테와 볼록한 유리 */
const porthole = (k: Kit, r: number, x: number, y: number, z: number, back = true) => [k.face([[r - 0.6, 0], [r, 0.6], [r, 1.8], [r - 0.9, 2.7], [r * 0.82, 2.7], [r * 0.79, 1.9], [r * 0.7, 1.9]], x, y, z, C.shell, 44, 0.35), k.face([[r * 0.8, 0.4], [r * 0.79, 2], [r * 0.6, 3], [r * 0.32, 3.6], [0, 3.8]], x, y, z, C.glass, 40), ...(back ? [k.face([[0, -7], [r * 0.4, -6.2], [r * 0.63, -3.8], [r * 0.72, 0.2]], x, y, z, C.glass, 32)] : [])];
function washer(k: Kit, { w, d, h, doors = [] }: Size) {
  const y = h * 0.45, r = drum(w, h), f = d - 4, l = doors[0], hole = r * 0.8, door = porthole(k, r, w / 2, y, f + 0.3);
  return [...hollow(k, w, h - 2, f, 2, C.white, C.shell, 1.6), k.hole(w, h - 2, hole, 0, 2, f, y, C.white, 0.5), k.face([[hole + 0.8, -Math.min(46, f - 6)], [hole + 0.8, 0.1], [hole, 0.1], [hole - 1.4, -2], [hole, -4], [hole, -Math.min(44, f - 8)], [0, -Math.min(44, f - 8)]], w / 2, y, f, C.chrome, 36), k.face([[2.4, 0], [2.4, 1], [0, 2]], w / 2, y, f - Math.min(44, f - 8), C.shell, 16),
    k.slab('z', w - 3.6, 10.4, 0.9, 1.8, h - 13.2, f, C.ink, 1.2, 0.3, 0.25), k.face([[3.7, 0], [3.7, 0.6], [3.4, 2.4], [0, 2.6]], w / 2, h - 8, f + 0.8, C.chrome, 28), k.box(12, 3.2, 0.3, w * 0.64, h - 9.6, f + 0.8, '#6fa3bd', 0.1), ...times(4, (i) => k.dial(0.5, 0.3, w * 0.17 + i * 4, h - 8, f + 0.8, '#8fc1d8')),
    ...k.edge(w * 0.28, 8.8, 2.8, h - 24, f, LINE), ...k.edge(w - 6, 11.5, 3, 4.5, f, LINE), ...[[6, 6], [w - 6, 6], [6, f - 6], [w - 6, f - 6]].map(([x, z]) => k.rod(2.7, 2, x, 0, z, C.ink)), ...(l ? [leaf(l, 0, f, door)] : door)];
}
function tv(k: Kit, { w, d, h }: Size) {
  const s = w * 0.584, low = h - s, r = Math.min(w, d) / 2 - 0.2, z = d / 2, mid = low + s / 2, a = w - 2.4, b = s - 2.4, on = z + 1.9;
  // 화면 속 언덕과 해
  const hill = (up: number, bend: number, color: string, i: number) => { const top = times(17, (j): P2 => { const x = (j / 16 - 0.5) * a; return [x, -b / 2 + b * (up + bend * Math.sin((j / 16) * 4 + i * 2.3))]; }); return k.at(plate('z', [...top, [a / 2, -b / 2], [-a / 2, -b / 2]], 0.12), color, w / 2, mid, on + 0.1 + i * 0.1); };
  return [k.spin([[r - 1.6, 2.6], [r, 3.2], [r, 4.4], [r - 1.4, 5.2], [4, 5.8], [0, 5.9]], w / 2, z, C.white, 40), ...times(5, (i) => k.ball(1.5, w / 2 + Math.sin(i * 1.257) * (r - 3.4), 1.5, z + Math.cos(i * 1.257) * (r - 3.4), C.ink)), k.rod(1.9, Math.max(mid - 5, 2), w / 2, 5, z - 2.6, C.white), k.box(5, 5, 4, w / 2 - 2.5, mid - 2.5, z - 3.6, C.shell, 1), k.slab('z', 14, 14, 1.4, w / 2 - 7, mid - 7, z - 2, C.shell, 2),
    k.slab('z', w, s, 2.8, 0, low, z - 0.9, C.white, 1.4, 0.5), k.slab('z', a, b, 0.25, 1.2, low + 1.2, on - 0.05, '#a9c6d4', 0.6, 0, 0.35), k.at(plate('z', circle(b * 0.12), 0.12), '#f3dfae', w * 0.68, mid + b * 0.2, on + 0.15), hill(0.44, 0.07, '#7f9a9c', 0), hill(0.32, 0.08, '#6b8577', 1), hill(0.17, 0.05, '#43594f', 2)];
}
/** 문짝마다 칸 하나. 옷이 걸린 칸과 선반이 있는 칸이 번갈아 온다. */
const inside = (k: Kit, w: number, h: number, d: number, n: number, low: number) => times(n, (i) => {
  const c = w / n, x = i * c, deep = d - 6, bar = h - 33;
  if (i % 3 === 2) return [0.2, 0.36, 0.52, 0.68, 0.84].flatMap((q, j) => [k.box(c - 1, 1.8, deep, x + 0.5, h * q, 2, C.board), ...pile(k, x + c * 0.18, h * q + 1.8, 6, c * 0.62, d * 0.58, [DYE[(j * 3) % 8], DYE[(j * 3 + 1) % 8], DYE[(j * 3 + 4) % 8]])]);
  return [k.box(c, 1.8, deep, x, h - 26, 2, C.board), ...pile(k, x + c * 0.12, h - 24.2, 7, c * 0.62, d * 0.6, [DYE[(i + 5) % 8], C.white, DYE[(i + 2) % 8]]), k.box(c, 2, 1.4, x, bar, d * 0.48, C.chrome, 0.6), ...clothes(k, x, c, bar + 1, d * 0.48 + 0.7, Math.min(42, d - 10), i * 3),
    ...(bar > 110 ? [k.box(c * 0.7, 17, d * 0.55, x + c * 0.12, low, 8, i % 2 ? '#c9d6de' : C.kraft, 0.4), k.box(c * 0.7 + 1, 2.4, d * 0.55 + 1, x + c * 0.12 - 0.5, low + 16.5, 7.5, i % 2 ? '#8fa9bd' : C.kraft, 0.4)] : [])];
}).flat();
/** 테두리를 두르고 가운데를 눌러 놓은 문짝 */
const panel = (k: Kit, w: number, h: number, x: number, y: number, z: number, color: string, rail = 6.5, t = 1.3, up = 0.6) => [k.box(w - 1, h - 1, t, x + 0.5, y + 0.5, z, color), k.box(rail, h, t + up, x, y, z, color, 0.2), k.box(rail, h, t + up, x + w - rail, y, z, color, 0.2), k.box(w - rail * 2, rail, t + up, x + rail, y, z, color), k.box(w - rail * 2, rail, t + up, x + rail, y + h - rail, z, color)];
function wardrobe(k: Kit, { w, d, h, doors = [] }: Size) {
  const z = d - 2;
  return [k.box(w - 2, 6.4, z - 3, 1, 0, 1, C.board), ...hollow(k, w, h - 6.4, z, 6.4, C.board, '#dcd6ca'), ...inside(k, w, h, z, doors.length || 2, 8.2),
    ...doors.map((l, i) => leaf(l, i, z, [...panel(k, l.len - 0.5, h - 7.2, from(l) + 0.25, 6.8, z + 0.1, C.paint), k.face([[0.7, 0], [0.7, 1.2], [1.6, 1.9], [1.5, 2.8], [0, 3.1]], l.side > 0 ? l.hinge + l.len - 3.5 : l.hinge - l.len + 3.5, Math.min(96, h * 0.55), d - 0.1, C.knob, 18)]))];
}
/** 붙박이장. 천장까지 메운다. 미닫이는 문이 앞뒤로 엇갈리고, 여닫이는 문짝이 나란하다. */
function closet(k: Kit, { w, d, h, doors = [] }: Size) {
  const top = 9, tall = h - top - 5.5, z = d - 6.5, slide = doors[0]?.slide;
  return [...hollow(k, w, h, z, 0, C.board, '#dcd6ca', 3), k.box(w, top, 6.3, 0, h - top, z, C.paint), k.box(w, 5, 6.3, 0, 0, z, C.board), k.box(3, h, 5, 0, 0, z, C.paint), k.box(3, h, 5, w - 3, 0, z, C.paint), ...inside(k, w, h - 9, z, doors.length || 2, 3),
    ...doors.map((l, i) => { const x = from(l), at = slide ? z + (i % 2 ? 0.4 : 3.4) : d - 2.4;
      return leaf(l, i, at, slide ? [k.box(l.len + 1, tall, 2.3, x - 0.5, 5.3, at, C.paint, 0.3), ...[0, 1].map((e) => k.box(2.2, tall, 2.7, e ? x + l.len - 1.7 : x - 0.5, 5.3, at, C.chrome, 0.3)), k.box(1, 40, 0.3, i % 2 ? x + l.len - 1.1 : x + 0.1, 5 + tall * 0.4, at + 2.6, C.ink)]
        : [...panel(k, l.len - 0.5, tall, x + 0.25, 5.3, at, C.paint, 7), k.box(1.2, 26, 1.6, l.side > 0 ? l.hinge + l.len - 4.6 : l.hinge - l.len + 3.4, h * 0.42, d - 0.4, C.knob, 0.5)]); })];
}
/** 못 쓰는 자리. 천장까지 선 기둥 */
const pillar = (k: Kit, { w, d, h }: Size) => [k.box(w, h, d, 0, 0, 0, C.wall), k.box(w + 1.6, 7, d + 1.6, -0.8, 0, -0.8, C.white)];
/** 앞에서 보아 왼쪽 앞다리 자리가 x, z인 나무 의자. 등받이가 +z 쪽 */
function chair(k: Kit, x: number, z: number) {
  const w = 42, d = 38, back = times(9, (i) => { const t = i / 4 - 1, a = x + w / 2 + t * 20, c = z + d + 3.5 - (1 - t * t) * -2.4; return ([[-0.7, -8.5], [0.7, -8.5], [0.9, 0], [0.7, 8.5], [-0.7, 8.5], [-0.9, 0]] as P2[]).map(([p, q]): P3 => [a, 73.5 + q, c + p + q * 0.12]); });
  return [k.slab('y', w, 2, d, x, 42.5, z, C.beech, 6, 0.6), k.soft(w - 3, 3.6, d - 3, x + 1.5, 44, z + 1.5, C.moss, 1.7, { step: 7, puff: 0.8 }), k.at(loft(back), C.beech, 0, 0, 0),
    ...[4, w - 4].flatMap((a) => [k.pipe([[x + a + (a < 9 ? -1.4 : 1.4), 0, z + 1.5], [x + a, 43, z + 5]], 1, C.beech, 0, 10, 1.6), k.pipe([[x + a + (a < 9 ? -1.4 : 1.4), 0, z + d + 1.5], [x + a, 43, z + d - 3], [x + a - (a < 9 ? 1 : -1), 81, z + d + 3.6]], 1.1, C.beech, 6, 10, 1.3), k.pipe([[x + a, 17, z + 3], [x + a, 17, z + d - 0.6]], 0.8, C.beech, 0, 8)]), k.pipe([[x + 3, 24, z + 3.4], [x + w - 3, 24, z + 3.4]], 0.8, C.beech, 0, 8)];
}
function desk(k: Kit, { w, d, h }: Size) {
  const x = w * 0.3, lamp = w - 15, z = d * 0.3, lid = [k.box(32, 21, 0.7, x - 16, h + 1.2, z, C.steel, 0.3), k.box(30.6, 19.4, 0.2, x - 15.3, h + 2, z + 0.65, '#2f4258', 0, 0.3)], tilt = new Group();
  lid.forEach((m) => { m.position.y -= h + 1.2; m.position.z -= z; }); tilt.add(...lid); tilt.position.set(0, h + 1.2, z); tilt.rotation.x = -0.3;
  return [k.slab('y', w, 3.4, d, 0, h - 3.4, 0, C.wood, 1.2, 0.4), ...[[7, 7], [w - 7, 7], [7, d - 7], [w - 7, d - 7]].flatMap(([a, b]) => [k.rod(1.3, h - 4, a, 0, b, C.paint, 2.2), k.rod(5.2, 0.7, a, h - 4.1, b, C.paint), k.rod(1.5, 1.6, a, 0, b, C.ink)]),
    k.slab('y', 32, 1.3, 22, x - 16, h, z, C.steel, 1.4, 0.3), k.box(27.6, 0.2, 9.6, x - 13.8, h + 1.25, z + 2.6, C.ink), ...times(4, (r) => times(11, (i) => k.box(2, 0.25, 1.7, x - 13.3 + i * 2.45, h + 1.4, z + 3 + r * 2.3, '#4b5058'))).flat(), k.box(10, 0.1, 6, x - 5, h + 1.28, z + 14, '#a9aeb4'), tilt,
    k.spin([[8, h], [8, h + 1.4], [7.4, h + 2], [0, h + 2.2]], lamp, 14, C.green, 28), k.pipe([[lamp, h + 1.5, 14], [lamp, h + 37, 14], [lamp - 14, h + 37, 14], [lamp - 14, h + 32, 14]], 0.8, C.knob, 7, 10), k.at(loft([[3, 33], [9.4, 24], [9, 24], [2.6, 32.4]].map(([r, y]) => circle(r, 28).map(([a, b]): P3 => [a, y, b]))), C.green, lamp - 14, h, 14), k.ball(2.6, lamp - 14, h + 27.5, 14, '#fff3d2'),
    k.box(22, 2.6, 15.5, w - 33, h, d - 21, C.rust, 0.3), k.box(20, 2.2, 14.5, w - 32, h + 2.6, d - 20.6, C.cream, 0.3), k.spin([[3.6, h], [4, h + 0.8], [4, h + 9], [3.6, h + 9], [3.6, h + 7], [0, h + 7]], x + 24, z + 13, C.cream, 24), k.pipe([[x + 27.6, h + 7.4, z + 13], [x + 30.6, h + 7.4, z + 13], [x + 30.6, h + 2.4, z + 13], [x + 27.6, h + 2.4, z + 13]], 0.5, C.cream, 1.6, 7), ...chair(k, w / 2 - 21, d - 22)];
}
function sofa(k: Kit, { w, d, h }: Size) {
  const arm = 14, side = Math.min(60, Math.max(40, h * 0.67)), n = Math.max(1, Math.round((w - arm * 2) / 68)), c = (w - arm * 2) / n, bw = w - 6, pillow = k.soft(40, 27, 13, w - arm - 45, 42.5, 34, C.rust, 5.5, { step: 4, puff: 2.4, seed: 1 });
  pillow.rotation.set(-0.42, 0, -0.14);
  return [...[[9, 9, -1], [w - 9, 9, 1], [9, d - 9, -1], [w - 9, d - 9, 1]].map(([x, z, s]) => k.pipe([[x + s * 1.6, 0, z + (z < d / 2 ? -1.6 : 1.6)], [x, 12, z]], 1, C.oak, 0, 14, 1.7)), k.box(w - arm * 2 + 2, 18, d - 8, arm - 1, 11, 4, C.linen, 2),
    k.tower([[11, bw, 21, 4, 10.5], [h - 12, bw, 17, 5, 8.5], [h - 5, bw - 0.6, 16, 6, 8.2], [h - 1.6, bw - 3, 12.6, 6, 7.8], [h, bw - 9, 7, 3.4, 7.4]], w / 2, 0, C.linen), ...[0, w - arm].map((x) => k.slab('x', arm, side - 11, d, x, 11, 0, C.linen, 6.4, 2.6)),
    ...times(n, (i) => k.soft(c - 0.4, 15, d - 19.5, arm + c * i + 0.2, 28, 18.5, C.pad, 5, { step: 5.5, puff: 2.6, crease: 0.35, seed: i * 2 })), ...times(n, (i) => { const b = k.soft(c - 2.4, Math.max(h - 40, 20), 17, arm + c * i + 1.2, 41, 17, C.pad, 7, { step: 5, puff: 2.4, crease: 0.5, seed: i + 4 }); b.rotation.x = -0.16; return b; }), pillow];
}
/** 싱크대 위 찬장과 레인지후드, 벽 타일. 뒷벽에 붙는다. */
export function cupboards(k: Kit, { w, d, h }: Size, sink: number) {
  const y = Math.max(sink + 55, Math.min(145, h - 60)), top = Math.min(h, y + 75), n = Math.max(1, Math.round(w / 45)), c = w / n, hood = plate('x', [[0, 0], [0, -5.8], [44, -5.8], [44, -3.6], [33, 0]], 40, 0.3), x = w - 18.5;
  return [k.box(w, top - y, d - 2, 0, y, 0, C.board), ...times(n, (i) => k.box(c - 0.4, top - y - 0.6, 2, i * c + 0.2, y + 0.3, d - 2, C.paint, 0.3)), ...times(n, (i) => k.box(12, 1, 1.2, (i + 0.5) * c - 6, y + 4, d, C.knob, 0.4)), k.box(w, y - sink, 0.8, 0, sink, 0, C.metro),
    ...(w > 70 ? [k.at(hood, C.chrome, x, y, 0), k.box(34, 0.4, 26, x - 17, y - 6.1, 8, '#7f8688')] : [])];
}
/** 베란다로 나가는 미닫이 유리문 두 짝. 한 짝은 열어 둔 모습이라 드나들 수 있다. */
export const slider = (k: Kit, w: number, h: number) => {
  const p = w * 0.52, sash = (x: number, z: number) => [k.box(4, h - 6, 3, x, 3, z, C.white), k.box(4, h - 6, 3, x + p - 4, 3, z, C.white), k.box(p, 6, 3, x, 3, z, C.white), k.box(p, 4, 3, x, h - 7, z, C.white), k.clear(p - 8, h - 14, x + 4, 9, z + 1.2)];
  return [k.box(w, 3, 9, 0, 0, -4.5, C.white), k.box(w, 4, 9, 0, h - 4, -4.5, C.white), k.box(3, h, 9, 0, 0, -4.5, C.white), k.box(3, h, 9, w - 3, 0, -4.5, C.white), ...sash(w - p - 2, -3.2), ...sash(w - p - 6, 0.6)];
};
/** 싱크대 아래 세탁기. 문이 앞에 드러난다. */
const under = (k: Kit, x: number, d: number, h: number) => {
  const w = 59, y = h * 0.42, mid = x + w / 2;
  return [k.box(w, h - 13, 3, x + 0.4, 9, d - 3, C.white, 0.6, 0.4), k.slab('z', w - 3, 8, 0.6, x + 1.9, h - 13.5, d, C.ink, 1, 0.2, 0.25), k.box(12, 2.6, 0.2, x + 6, h - 11, d + 0.6, '#6fa3bd'), k.face([[2.6, 0], [2.4, 1.6], [0, 1.8]], x + w * 0.66, h - 9.6, d + 0.5, C.chrome, 22), ...porthole(k, 21, mid, y, d, false)];
};
export function counter(k: Kit, { w, d, h }: Size, built = false) {
  const free = built ? Math.max(w - 60, 0) : w, n = Math.max(1, Math.round(free / 45)), c = free / n, s = Math.min(40, w * 0.44), t = Math.min(38, d * 0.64), x = 3.5, z = d - 6 - t, hob = w - s - 12 > 28, hx = w - 18.5, hz = d / 2 + 1, low = h - 3.2, top = '#dcdad3', fd = Math.min(50, d - 8);
  return [k.box(w - 0.4, 10, d - 7, 0.2, 0, 0, '#9a9d9c'), k.box(w, 1.8, d - 3.4, 0, 9.8, 0, C.board), k.box(w, low - 10, 1.8, 0, 10, 0, C.board), ...[0, w - 1.8].map((a) => k.box(1.8, low - 10, d - 3.4, a, 10, 0, C.board)), k.box(w, low - 10, 1.4, 0, 10, d - 3.4, C.board),
    ...times(free > 20 ? n : 0, (i) => [k.box(c - 0.4, low - 27, 2, i * c + 0.2, 10.4, d - 2, C.sage, 0.25), k.box(c - 0.4, 14, 2, i * c + 0.2, low - 15.6, d - 2, C.sage, 0.25), k.box(16, 1.2, 1.3, (i + 0.5) * c - 8, low - 22, d, C.knob, 0.5), k.box(16, 1.2, 1.3, (i + 0.5) * c - 8, low - 7, d, C.knob, 0.5)]).flat(), ...(built ? under(k, w - 60, d, h) : []),
    k.box(x + 1, 3.2, d, 0, low, 0, top), k.box(w - x - s + 1, 3.2, d, x + s - 1, low, 0, top), k.box(s, 3.2, z + 1, x, low, 0, top), k.box(s, 3.2, d - z - t + 1, x, low, z + t - 1, top),
    k.tower([[h - 17, s - 2, t - 2, 4, 0], [h - 1, s - 0.4, t - 0.4, 4.6, 0], [h + 0.3, s + 0.6, t + 0.6, 4.8, 0], [h + 0.3, s - 1.8, t - 1.8, 4, 0], [h - 15, s - 3.4, t - 3.4, 3.4, 0], [h - 16, s - 7, t - 7, 3, 0]], x + s / 2, z + t / 2, C.chrome), k.rod(4.2, 0.4, x + s / 2, h - 16, z + t / 2, '#8d9395'),
    k.pipe([[x + s / 2, h - 1, z - 4], [x + s / 2, h + 28, z - 4], [x + s / 2, h + 28, z + 13], [x + s / 2, h + 21, z + 13]], 1.2, C.chrome, 6, 12), k.rod(1.8, 6, x + s / 2 + 6.5, h, z - 4, C.chrome),
    ...(hob ? [k.slab('y', 30, 0.6, fd, hx - 15, h, hz - fd / 2, C.glass, 1, 0.1), ...[[-12, 10], [11, 8]].flatMap(([a, r]) => [k.rod(r, 0.06, hx, h + 0.6, hz + a, '#9aa1a5'), k.rod(r - 0.5, 0.1, hx, h + 0.6, hz + a, C.glass)]),
      k.spin([[8.4, h + 0.7], [9, h + 1.4], [9, h + 10.6], [9.4, h + 10.8], [9.4, h + 11.4], [5, h + 12.6], [1.3, h + 13], [1.6, h + 15], [0, h + 15.2]], hx, hz - 11, C.green, 30), k.pipe([[hx - 12, h + 9, hz - 11], [hx + 12, h + 9, hz - 11]], 0.8, C.green, 0, 8)] : [])];
}
function shelf(k: Kit, { w, d, h }: Size) {
  const n = Math.max(2, Math.round(h / 34)), step = (h - 2) / n, colors = ['#5f7488', C.cream, C.rust, C.ink, '#d8cbb3', C.moss];
  return [k.box(2, h, d, 0, 0, 0, C.wood), k.box(2, h, d, w - 2, 0, 0, C.wood), k.box(w - 4, h, 1, 2, 0, 0, C.wood), ...times(n + 1, (i) => k.box(w - 4, 2, d, 2, i * step, 0, C.wood)),
    ...times(n, (i) => times(Math.floor((w - 12) / 6) - ((i * 3) % 5), (j) => (j * 7 + i * 3) % 9 === 4 ? null : k.box(4.6, step * (0.55 + ((i * 5 + j * 3) % 4) * 0.08), d * 0.66, 5 + j * 6, i * step + 2, 3, colors[(i * 2 + j) % 6], 0.3))).flat().filter((x) => x !== null)];
}
function rack(k: Kit, { w, d, h }: Size) {
  const pipe = (len: number, x: number, y: number, z: number, along: 'x' | 'z') => { const m = k.rod(0.8, len, 0, 0, 0, C.steel); m.rotation.set(along === 'z' ? Math.PI / 2 : 0, 0, along === 'x' ? Math.PI / 2 : 0); m.position.set(x, y, z); return m; };
  return [...[4, w - 4].flatMap((x) => [k.rod(0.9, h, x, 0, 2, C.steel), k.rod(0.9, h, x, 0, d - 2, C.steel), pipe(d - 4, x, 12, d / 2, 'z')]), ...times(7, (i) => pipe(w, w / 2, h - 1, 2 + ((d - 4) / 6) * i, 'x')), k.box(w * 0.26, 46, 1.6, w * 0.1, h - 46, d - 3, '#5f7488', 0.6), k.box(w * 0.26, 38, 1.6, w * 0.6, h - 38, d - 3, C.cream, 0.6), k.box(w * 0.2, 42, 1.6, w * 0.38, h - 42, d * 0.42, C.rust, 0.6)];
}
const table = (k: Kit, { w, d, h }: Size) => [k.slab('y', w, 3, d, 0, h - 3, 0, C.beech, 5, 0.8), k.box(w - 16, 5, 2, 8, h - 8, 8, C.beech), k.box(w - 16, 5, 2, 8, h - 8, d - 10, C.beech), ...legs(k, w, d, h - 3, 8, 2.4, C.oak), ...[0.25, 0.75].flatMap((q) => [k.spin([[6, h], [11, h + 1.4], [10.6, h + 1.5], [5.6, h + 0.5], [0, h + 0.5]], w / 2, d * q, C.white, 28)])];
function micro(k: Kit, { w, d, h }: Size) {
  const box = Math.min(28, h * 0.4), y = h - box, mw = w - 8;
  return [...legs(k, w, d, h - 2, 2, 1.4, C.ink), k.box(w, 2, d, 0, y - 2, 0, C.wood, 0.5), k.box(w, 2, d, 0, 10, 0, C.wood, 0.5), k.box(mw, box, d - 6, 4, y, 2, C.white, 1.4, 0.5), k.box(mw * 0.68, box - 6, 0.8, 6, y + 3, d - 4.2, C.glass, 0.3, 0.3), k.dial(2.4, 1.4, 4 + mw * 0.86, y + box * 0.35, d - 4.2, C.steel), k.box(mw * 0.14, 3, 0.6, 4 + mw * 0.79, y + box * 0.68, d - 4.2, C.glass)];
}
/** 변기. 등이 z=-26 */
export const toilet = (k: Kit) => [k.tower([[0, 21, 44, 9, 6], [14, 20, 40, 9, 5], [28, 28, 44, 13, 9], [37.4, 35, 47, 17, 11.4], [38.4, 35, 47, 17, 11.4]], 0, 0, C.white, 0.3), k.box(21, 38, 22, -10.5, 0, -25, C.white, 2), k.tower([[38.6, 36.4, 45, 17.6, 12.4], [40.6, 37, 45.6, 18, 12.4], [42.2, 36, 44.6, 17.4, 12.4], [42.8, 32, 40, 15, 12.4]], 0, 0, C.white, 0.3), k.box(38, 36, 18, -19, 38, -26, C.white, 2.6, 0.3), k.box(39, 2.6, 19, -19.5, 73, -26, C.white, 1.1, 0.3), k.rod(2.3, 0.6, 0, 75.6, -16.5, C.chrome)];
/** 세면대. 등이 z=-20 */
export const basin = (k: Kit) => [k.tower([[0, 18, 17, 6, -9], [40, 16, 15, 6, -10], [71, 20, 20, 7, -9]], 0, 0, C.white, 0.3), k.tower([[69, 34, 26, 9, -4], [74, 46, 36, 11, -1.6], [82, 50, 40, 12, 0], [83, 49.4, 39.4, 12, 0], [83, 41, 27, 11, 1.8], [77, 34, 21, 9, 1.6], [73, 18, 12, 5, 1]], 0, 0, C.white, 0.3), k.rod(2, 0.3, 0, 73, 1, C.chrome), k.pipe([[0, 82, -15.5], [0, 95, -15.5], [0, 95, -4], [0, 92.6, -4]], 1.1, C.chrome, 2.2, 10), k.rod(1.2, 3.5, 7, 83, -15.5, C.chrome)];

/** 거울장. 벽이 z=0, 가운데가 x=0 */
export const mirror = (k: Kit, w: number) => [k.box(w, 70, 13, -w / 2, 120, 0, C.paint, 0.3), ...[0, 1].map((i) => { const m = k.box(w / 2 - 0.5, 69.4, 0.8, i ? 0.2 : -w / 2 + 0.3, 120.3, 13, '#c4d5db', 0.2, 0.08); return m; })];
/** 샤워기와 줄, 손잡이. 벽이 z=0, 가운데가 x=0 */
export const shower = (k: Kit) => [k.slab('z', 26, 5, 5, -13, 102.5, 1, C.chrome, 2.2, 0.8), k.pipe([[0, 105, 4.5], [0, 199, 4.5], [0, 199, 33], [0, 195, 33]], 1.1, C.chrome, 2.6, 10), k.rod(10, 1, 0, 194.4, 33, C.chrome), k.pipe([[6, 104, 4.5], [6, 64, 4.5], [16.5, 64, 7.5], [16.5, 129, 7.5]], 0.65, C.chrome, 5, 7), k.pipe([[16.5, 127, 7.5], [16.5, 145, 7.5], [16.5, 150, 12.5]], 1.2, C.chrome, 2, 9), k.dial(1.7, 5, 0, 185, 0, C.chrome), k.dial(2, 6, 16.5, 133, 0, C.chrome)];

// 문과 창, 벽에 붙는 것. x는 왼쪽 끝에서, z는 벽의 가운데에서 방 안쪽(+)으로 잰다. T는 벽 두께 ----------
export const DOOR_H = 203;
/** 문틀과 문선 */
export function casing(k: Kit, w: number, T: number, color: string = C.trim) {
  const h = DOOR_H, deep = T + 1.4, face = [-(T / 2) - 1.2, T / 2 + 0.2];
  return [k.box(3, h, deep, 0, 0, -deep / 2, color), k.box(3, h, deep, w - 3, 0, -deep / 2, color), k.box(w - 6, 3, deep, 3, h - 3, -deep / 2, color), ...face.flatMap((z) => [k.box(4.4, h + 3, 1, -2.6, 0, z, color, 0.3), k.box(4.4, h + 3, 1, w - 1.8, 0, z, color, 0.3), k.box(w + 5.2, 4.4, 1, -2.6, h - 1.4, z, color, 0.3)])];
}
const lever = (k: Kit, x: number, z: number, to: number, out: number) => [k.pipe([[x, 96, z], [x, 96, z + out * 5], [x + to * 11, 96, z + out * 5]], 0.95, C.chrome, 1.6, 9), k.box(4.6, 4.6, 0.6, x - 2.3, 93.7, z - 0.3 + out * 0.3, C.chrome, 0.2)];
/** 방문과 화장실 문. 경첩이 x=0, 문짝은 +x로 뻗는다. 위아래로 눌린 판이 두 개 있다. */
export function inner(k: Kit, w: number) {
  const h = DOOR_H - 4.5, r = 10, t = 3.6, cut = h * 0.4;
  return [k.box(w - 0.6, h - 0.6, t - 1.2, 0.3, 1.3, -t / 2 + 0.6, C.paint), ...[-t / 2, t / 2 - 0.6].flatMap((z) => [k.box(r, h, 0.6, 0, 1, z, C.paint), k.box(r, h, 0.6, w - r, 1, z, C.paint), ...[[1, 18], [cut, 13], [h - 11, 12]].map(([y, a]) => k.box(w - r * 2, a, 0.6, r, y, z, C.paint)), ...[[19, cut - 19], [cut + 13, h - 24 - cut]].map(([y, a]) => k.box(w - r * 2 - 7, a - 7, 0.4, r + 3.5, y + 3.5, z + 0.1, C.paint, 0.18))]),
    ...lever(k, w - 6, t / 2, -1, 1), ...lever(k, w - 6, -t / 2, -1, -1), ...[24, 170].map((y) => k.rod(0.7, 10, 0, y, t / 2, C.chrome))];
}
/** 현관문. 안쪽에서 본 모습이라 잠금장치와 도어클로저가 있다. */
export function entry(k: Kit, w: number, T: number) {
  const a = w - 6, h = DOOR_H - 3, z = T / 2 - 4.6, f = z + 4.2;
  return [...casing(k, w, T, C.iron), k.box(a, h, 4.2, 3, 0, z, C.door, 0, 0.55), ...k.edge(a - 20, h - 126, 13, 114, f, '#46504c', 1.4), ...k.edge(a - 20, 74, 13, 14, f, '#46504c', 1.4), k.slab('z', 6.6, 18, 2.5, 6, 104, f, C.ink, 1.2, 0.5, 0.3), ...lever(k, 9.5, f, 1, 1), k.dial(1.3, 0.6, w / 2, 150, f, C.chrome), k.box(23, 5.8, 4.2, w - 32, h - 9, f, C.chrome, 0.8), k.box(24, 1, 1.4, w - 50, h - 6.5, f + 3, C.chrome, 0.3), k.box(w - 6, 1.6, T + 1, 3, 0, -T / 2 - 0.5, C.steel, 0.3)];
}
/** 미닫이 창 두 짝과 창틀, 커튼. 아래가 y, 높이가 h */
export function window(k: Kit, w: number, h: number, y: number, T: number) {
  const f = T / 2, half = w / 2 + 1.5, sash = (x: number, z: number) => [k.box(4.5, h - 8, 2, x, y + 4, z, C.white, 0.3), k.box(4.5, h - 8, 2, x + half - 8.5, y + 4, z, C.white, 0.3), k.box(half - 13, 4.5, 2, x + 4.5, y + 4, z, C.white), k.box(half - 13, 4.5, 2, x + 4.5, y + h - 8.5, z, C.white)];
  const glass = k.box(w - 8, h - 8, T + 1, 4, y + 4, -(T + 1) / 2, '#cfe6f7'); glass.material = k.glow('#d6eaf8');
  const drape = (x: number, wide: number) => { const n = 28, at = (i: number, b: number): P2 => [x + (i / n) * wide, f + 5.4 + b + Math.sin((i / n) * wide * 0.78) * 1.7], ring = [...times(n + 1, (i) => at(i, 0.35)), ...times(n + 1, (i) => at(n - i, -0.35))]; return k.at(loft([y - 24, y + h + 8].map((v) => ring.map(([a, b]): P3 => [a, v, b])), [false, false]), C.cream, 0, 0, 0); };
  return [glass, k.box(4, h, T + 3, 0, y, -(T + 3) / 2, C.white), k.box(4, h, T + 3, w - 4, y, -(T + 3) / 2, C.white), k.box(w, 4, T + 3, 0, y, -(T + 3) / 2, C.white), k.box(w, 4, T + 3, 0, y + h - 4, -(T + 3) / 2, C.white), ...sash(4, f + 0.4), ...sash(w - half, f + 1.6), k.box(1.6, 13, 1.1, half - 2.4, y + h / 2 - 6, f + 3, '#a9aeb0', 0.4), k.box(1.6, 13, 1.1, w - 7, y + h / 2 - 6, f + 3.4, '#a9aeb0', 0.4),
    ...[[-5, 5, h + 10, y - 5], [w, 5, h + 10, y - 5]].map(([x, a, b, v]) => k.box(a, b, 1.4, x, v, f, C.trim, 0.3)), k.box(w, 5, 1.4, 0, y + h, f, C.trim), k.box(w + 14, 2.4, 5, -7, y - 2.4, f, C.trim, 0.5), drape(-15, 23), drape(w - 8, 23), k.pipe([[-18, y + h + 9.5, f + 5.4], [w + 18, y + h + 9.5, f + 5.4]], 1.1, C.knob, 0, 10), ...[-17, w + 17].flatMap((x) => [k.box(1.4, 1.4, 6, x - 0.7, y + h + 8.8, f, C.knob), k.ball(1.8, x + (x < 0 ? -1.4 : 1.4), y + h + 9.5, f + 5.4, C.knob)])];
}
/** 콘센트. 가운데가 x */
export const outlet = (k: Kit, x: number, f: number) => [k.box(12, 7.6, 0.8, x - 6, 26, f, C.white, 0.3), ...[-2.8, 2.8].flatMap((a) => [k.dial(2, 0.1, x + a, 29.8, f + 0.8, '#dedcd5'), ...[-0.95, 0.95].map((b) => k.dial(0.3, 0.1, x + a + b, 29.8, f + 0.9, C.ink))])];
/** 전등 스위치 */
export const toggle = (k: Kit, x: number, f: number) => [k.box(7.2, 12, 0.8, x - 3.6, 114, f, C.white, 0.3), ...[0, 1].map((i) => k.box(4.8, 4.2, 0.4, x - 2.4, 115.4 + i * 4.8, f + 0.8, C.board, 0.15))];

/** 누운 사람. 머리가 z=0 쪽. cover면 이불을 덮은 모습 */
export function person(k: Kit, tall: number, cover: boolean): Object3D[] {
  const r = tall * 0.06, neck = r * 2, hip = tall * 0.53, up = cover ? 6 : 0, y = r + up, head = k.ball(r, 0, y, r, C.skin), hair = k.mesh(new SphereGeometry(r * 1.07, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), C.ink);
  hair.position.set(0, y - 0.4, r - 0.5); hair.rotation.x = -Math.PI * 0.62;
  const eyes = [-1, 1].map((s) => k.box(r * 0.36, 0.5, 0.7, s * r * 0.4 - r * 0.18, y + r * 0.9, r * 1.14, C.ink)), chest = k.pill(15, neck + 1, cover ? 70 : hip + 6, 0, cover ? 5 : 9, C.white, 0.6);
  chest.scale.x = 1.35;
  if (cover) { const body = k.pill(17, 44, tall + 2, 0, 2, C.blue, 0.42); body.scale.x = 1.15; return [head, hair, ...eyes, chest, body]; }
  return [head, hair, ...eyes, chest, ...[-1, 1].flatMap((s) => [k.pill(6.6, hip - 6, tall, s * 9, 7, C.ink), k.pill(4.4, neck + 7, hip + 6, s * 25, 5.5, C.skin)])];
}

export function furniture(k: Kit, look: string, size: Size, mattress: number): Group {
  const g = new Group(), { w, d, h } = size;
  const make: Record<string, () => Object3D[]> = {
    bed: () => bed(k, size, mattress), fridge: () => fridge(k, size), washer: () => washer(k, size), tv: () => tv(k, size), wardrobe: () => wardrobe(k, size), closet: () => closet(k, size),
    desk: () => desk(k, size), sofa: () => sofa(k, size), sink: () => counter(k, size), shelf: () => shelf(k, size), rack: () => rack(k, size), table: () => table(k, size), micro: () => micro(k, size), hanger: () => hanger(k, size), drawer: () => drawer(k, size), gap: () => gap(k, size), block: () => pillar(k, size),
  };
  g.add(...(Object.hasOwn(make, look) ? make[look]() : [k.box(w, h, d, 0, 0, 0, C.shell, 2)]));
  k.merge(g);
  return g;
}
