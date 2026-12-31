// 3D Builds에서 만든 에어컨, 행거, 서랍장, 틈새 수납장. 치수와 색을 그대로 옮겼다. 단위 cm, 왼쪽 끝이 x=0, 등이 z=0, 앞이 +z.
// 판 두께, 손잡이, 바퀴는 크기가 바뀌어도 같고 옷, 서랍, 칸의 수가 바뀐다.
import { CylinderGeometry, ExtrudeGeometry, Shape, type Mesh } from 'three';
import { C, times, type Kit, type Size } from './kit.ts';
import type { P2 } from './shapes.ts';

const BLACK = '#33363a', RAIL = '#f2f1ed', GREY = '#8d9294', PAPER = '#ece7db', NAVY = '#5f7488', ICE = '#c9d3da', TAN = '#a98467', DARK = '#3f4a57', ROUGH = { gloss: 0.35, metal: 0.35, matte: 0.85 };
/** 옆모습(z, y)을 x 방향으로 len만큼 뽑은 것 */
function strip(k: Kit, color: string, x: number, y: number, z: number, len: number, side: P2[], rough?: number) {
  const g = new ExtrudeGeometry(new Shape(side.map(([a, b]) => ({ x: a, y: b })) as ConstructorParameters<typeof Shape>[0]), { depth: len, bevelEnabled: false });
  g.rotateY(-Math.PI / 2); g.translate(len, 0, 0);
  return k.at(g, color, x, y, z, rough);
}
/** 가는 원기둥. 아래(axis가 z면 뒤, x면 왼쪽) 끝이 x, y, z */
function bar(k: Kit, color: string, x: number, y: number, z: number, r: number, len: number, axis: 'x' | 'y' | 'z' = 'y', seg = 8, top = r) {
  const g = new CylinderGeometry(top, r, len, seg); g.translate(0, len / 2, 0);
  if (axis === 'z') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateZ(-Math.PI / 2);
  return k.at(g, color, x, y, z, ROUGH.metal);
}

/** 벽걸이 에어컨. 아래가 y */
export function aircon(k: Kit, { w, d, h }: Size, y: number): Mesh[] {
  const s = Math.min(1, d / 12, h / 14), end = Math.min(4.5, w / 8), wide = w - end * 2, z = (v: number) => d - v * s, x = -w / 2, front: P2[] = [[d, 7.4 * s], [d, h - 3.4 * s], [z(0.35), h - 1.8 * s], [z(1.7), h - 0.4 * s], [z(3.4), h], [0, h]];
  const light = k.box(Math.min(3.4, w * 0.12), 0.5, 0.24, x + w - Math.min(9.5, w * 0.3), y + 10.2 * s, d - 0.2, C.white); light.material = k.glow('#7fb2c9');
  return [
    // 양 끝은 막혀 있고 가운데 앞 아래가 바람 나오는 틈으로 파였다
    ...[0, w - end].map((a) => strip(k, '#f8f8f5', x + a, y, 0, end, [[0, 0], [z(7.4), 0], [z(6.2), 0.4 * s], [z(1.2), 4.8 * s], ...front], ROUGH.gloss)),
    strip(k, '#f8f8f5', x + end, y, 0, wide, [[0, 0], [z(7.4), 0], [z(8), 1.8 * s], [z(2.4), 6.7 * s], [z(0.7), 5.8 * s], ...front], ROUGH.gloss),
    strip(k, '#2b3034', x + end, y, 0, wide, [[z(7.5), 1 * s], [z(2), 5.8 * s], [z(2.6), 6.5 * s], [z(8), 1.7 * s]]),
    strip(k, C.paint, x + end + 0.4, y, 0, wide - 0.8, [[z(6.7), 0.35 * s], [z(1.3), 2.3 * s], [z(1.4), 2.8 * s], [z(6.8), 0.85 * s]], ROUGH.gloss),
    // 앞판 아래 가는 틈, 표시등, 위쪽 공기 들어가는 살
    k.box(w - 0.2, 0.25, 0.23, x + 0.1, y + 7.9 * s, d - 0.2, '#a9aeb0'), light, ...times(Math.min(6, Math.floor((d - 6) / 1.7)), (i) => k.box(wide, 0.23, 0.6, x + end, y + h - 0.2, 2.7 + i * 1.6, '#7f8688')),
  ];
}

const HUNG = [NAVY, '#f3f0e8', C.rust, C.moss, '#d8cbb3', DARK, ICE, TAN, PAPER], LONG = [98, 69, 112, 76, 90, 64, 106, 82, 72], THICK = [3.4, 2.4, 3.8, 3, 2.6, 4, 3, 3.6, 2.6];
/** 바퀴 달린 이동식 행거. 폭이 넓어지면 옷 수가 는다 */
export function hanger(k: Kit, { w, d, h }: Size): Mesh[] {
  const r = Math.min(1.4, w / 16), i = Math.min(4, w / 5), wheel = Math.min(2.5, h / 12, d / 8), low = wheel * 2 + 2.6, rail = h - r, mid = d / 2, wz = Math.min(3, d / 5);
  const top = low + r, t = Math.min(1.6, h / 20), in0 = Math.min(2, d / 10), y = top + t, out: Mesh[] = [
    k.pipe([[i, low, mid], [i, rail, mid], [w - i, rail, mid], [w - i, low, mid]], r, BLACK, Math.min(6, w / 5, h / 5), 8), k.box(w, t, d - in0 * 2, 0, top, in0, C.wood, 0.25),
    ...[i, w - i].flatMap((x) => [bar(k, BLACK, x, low, 0, r, d, 'z'), ...[wz, d - wz].flatMap((z) => [bar(k, C.chrome, x, wheel, z, Math.min(1.1, r), low - wheel, 'y', 6), bar(k, '#1f2023', x - Math.min(1, r), wheel, z, wheel, Math.min(2, r * 2), 'x', 12)])]),
  ];
  // 옷. 어깨선과 소매는 제 크기를 지키고 길이만 다르다. 자락은 선반 위 물건에 닿지 않는다
  const hook = rail - r - 5, stuff = h > 70 && d > 24 && w > 34, floor = y + (stuff ? 19 : 3), room = w - i * 2 - 8, n = Math.max(1, Math.round(room / 9.2)), a = Math.min(21, d / 2), b = a * 0.8;
  if (hook - floor > 24 && room > 4) for (let j = 0; j < n; j++) {
    const x = i + 4 + (room * (j + 0.5)) / n, len = Math.min(LONG[j % 9], hook - floor), thick = THICK[j % 9], arm = Math.min(33, len * 0.5);
    out.push(strip(k, HUNG[j % 9], x - thick / 2, hook, mid, thick, [[-b * 1.05, -len + 0.6], [b * 1.03, -len], [b, -arm - 0.5], [a, -arm], [a * 0.97, -7], [a * 0.22, 0], [-a * 0.22, 0], [-a * 0.97, -7], [-a, -arm - 0.5], [-b, -arm]], 1), bar(k, GREY, x, hook - 0.6, mid, 0.25, rail - hook + 0.6, 'y', 4));
  }
  if (!stuff) return out;
  // 선반 위의 갠 옷과 신발 상자
  const pw = Math.min(30, w * 0.36), pd = Math.min(26, d - 12), bw = Math.min(32, w * 0.36), bd = Math.min(23, d - 14), px = w * 0.25 - pw / 2, bx = w * 0.735 - bw / 2;
  return [...out, ...['#6b7f8f', '#efeae0', C.moss].map((c, j) => k.box(pw - j * 0.8, 4.2, pd, px + j * 0.4, y + j * 4.2, mid - pd / 2, c, 1.3)), k.box(bw, 10.5, bd, bx, y, mid - bd / 2, C.kraft, 0.3), k.box(bw + 0.8, 2.8, bd + 0.8, bx - 0.4, y + 10.5, mid - bd / 2 - 0.4, '#8fa3b0', 0.3)];
}

/** 서랍장. 높이에 맞춰 서랍 수가 바뀐다. 78cm면 3단 */
export function drawer(k: Kit, { w, d, h }: Size): Mesh[] {
  const t = Math.min(2.4, h / 8), foot = Math.min(5, h / 8), f = d - Math.min(4, d / 4), body = h - t - foot, n = Math.max(1, Math.round((body - 0.4) / 23.4)), each = (body - 0.4) / n, fr = Math.min(1.7, w / 12), grip = Math.min(24, w * 0.5), fx = Math.min(4.5, w / 5), fz = Math.min(4, f / 4);
  return [
    ...[fx, w - fx].flatMap((x) => [fz, f - fz].map((z) => bar(k, C.oak, x, 0, z, fr * 0.8, foot + 0.1, 'y', 10, fr))),
    k.box(w - 0.8, body, f, 0.4, foot, 0, C.board), k.box(w - 1, body - 0.6, 0.05, 0.5, foot + 0.4, f, GREY), k.box(w, t, Math.min(f + 2.2, d), 0, h - t, 0, C.wood, 0.3), // 앞판 사이로 어두운 틈이 보인다
    ...times(n, (i) => {
      const y = foot + 0.45 + i * each, tall = each - 0.45, g = y + tall - Math.min(5.8, tall / 3);
      return [k.box(w - 0.6, tall, (d - f) / 2, 0.3, y, f + 0.05, C.paint, 0.25), ...[w / 2 - grip * 0.4, w / 2 + grip * 0.4].map((x) => k.box(1, 0.9, (d - f) / 2 - 0.6, x - 0.5, g - 0.45, d - (d - f) / 2, C.knob)), k.box(grip, 1.3, 1, w / 2 - grip / 2, g - 0.65, d - 1, C.knob, 0.35)];
    }).flat(),
  ];
}

/** 병과 통: 반지름, 높이, 색, 뚜껑 색, 목 굵기(없으면 통) */
type Jar = [r: number, h: number, color: string, lid: string, neck?: number];
const JARS: Jar[] = [[4.6, 17, '#c9d9d2', C.paint, 1.7], [4.6, 15, TAN, DARK, 1.6], [5.6, 14, PAPER, C.knob], [4.4, 13, '#d9a441', C.paint], [4.4, 16, '#7b9e87', BLACK, 1.5], [6, 10.5, '#b9654c', PAPER], [4, 15, PAPER, NAVY, 1.5], [5.2, 9.5, '#8c9a86', C.paint], [5.2, 13, NAVY, C.paint], [4.2, 8, '#f4f1ea', '#b9654c'], [4.2, 8, ICE, C.knob], [4.2, 8, '#8c9a86', C.paint]];
function jar(k: Kit, x: number, y: number, z: number, [r0, h0, color, lid, neck]: Jar, most: number, room: number): Mesh[] {
  const r = Math.min(r0, most), h = Math.min(h0, room - 1.4), n = neck && Math.min(neck, r * 0.5);
  return n ? [bar(k, color, x, y, z, r, h * 0.62, 'y', 12), bar(k, color, x, y + h * 0.62, z, r, h * 0.16, 'y', 12, n), bar(k, color, x, y + h * 0.78, z, n, h * 0.22, 'y', 8), bar(k, lid, x, y + h, z, n + 0.2, 1.4)] : [bar(k, color, x, y, z, r, h, 'y', 14), bar(k, lid, x, y + h, z, r + 0.15, 1.2, 'y', 14)];
}
/** 싱크대 옆 틈에 넣는 바퀴 달린 수납장. 높이 90cm면 4단 */
export function gap(k: Kit, { w, d, h }: Size): Mesh[] {
  const wheel = Math.min(2, h / 14), low = wheel * 2 + 1.6, p = Math.min(0.8, w / 14), i = Math.min(1.2, w / 9), rim = Math.min(4.4, h / 10), n = Math.max(2, Math.round((h - low - 13.6) / 23.6) + 1), step = (h - low - Math.min(13.6, h * 0.16)) / (n - 1), wx = Math.min(2.8, w / 4), wz = Math.min(4, d / 5), many = Math.floor((d - 4) / 12.5), most = Math.min(6, w / 2 - 2);
  return [
    ...[i, w - i].flatMap((x) => [i, d - i].map((z) => bar(k, RAIL, x, low, z, p, h - low - p))), ...[i, d - i].map((z) => bar(k, RAIL, i - p, h - 0.9, z, Math.min(0.7, p), w - i * 2 + p * 2, 'x')),
    ...[wx, w - wx].flatMap((x) => [wz, d - wz].flatMap((z) => [k.box(0.8, low - wheel, 2, x - 0.4, wheel, z - 1, C.chrome), bar(k, '#5a5d5f', x - 0.8, wheel, z, wheel, 1.6, 'x', 12)])),
    ...times(n, (q) => {
      const y = low + q * step, last = q === n - 1, room = (last ? h - y - 1 : step) - 2.5;
      return [k.box(w, 1, d, 0, y, 0, RAIL), ...[0, w - 0.4].map((x) => k.box(0.4, rim - 1, d, x, y + 1, 0, RAIL)), ...[0, d - 0.4].map((z) => k.box(w - 0.8, rim - 1, 0.4, 0.4, y + 1, z, RAIL)),
        ...(most < 2 || room < 6 ? [] : times(many, (j) => jar(k, w / 2, y + 1, d - 2 - ((d - 4) * (j + 0.5)) / many, last ? JARS[9 + (j % 3)] : JARS[(q % 3) * 3 + (j % 3)], most, room)).flat())];
    }).flat(),
  ];
}
