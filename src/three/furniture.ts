// 살림을 입체로 만든다. 단위 cm. 등이 z=0 벽에 닿고 앞이 +z를 본다. 가로 w, 깊이 d, 높이 h는 제품의 실제 크기다.
import { BufferAttribute, BoxGeometry, CapsuleGeometry, CylinderGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, BufferGeometry, type Material, type Object3D } from 'three';
import { drum, type Leaf } from '@/lib/doors.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Skin, spread, type Grain } from './look.ts';

/** 모서리를 둥글린 상자. 방향은 한 번만 구해 두고 크기만 바꿔 쓴다. 3D를 열 때 상자를 수백 개 만들어서 가벼워야 한다. */
const balls = new Map<number, Float32Array>();
function rounded(w: number, h: number, d: number, r: number) {
  const n = r <= 0.6 ? 3 : r <= 2.5 ? 5 : 7; // 작은 모서리는 덜 잘게 나눈다
  if (!balls.has(n)) {
    const from = new BoxGeometry(1, 1, 1, n, n, n), g = from.toNonIndexed(), a = g.getAttribute('position').array as Float32Array, out = new Float32Array(a.length);
    for (let i = 0; i < a.length; i += 3) { const l = Math.hypot(a[i], a[i + 1], a[i + 2]); for (let k = 0; k < 3; k++) out[i + k] = a[i + k] / l; }
    balls.set(n, out); from.dispose(); g.dispose();
  }
  const way = balls.get(n)!, at = new Float32Array(way.length), half = [w / 2 - r, h / 2 - r, d / 2 - r], g = new BufferGeometry();
  for (let i = 0; i < way.length; i++) at[i] = Math.sign(way[i]) * half[i % 3] + way[i] * r;
  g.setAttribute('position', new BufferAttribute(at, 3)); g.setAttribute('normal', new BufferAttribute(way.slice(), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array((way.length / 3) * 2), 2));
  return g;
}

export const C = {
  white: '#fdfdfb', shell: '#dfe4ea', steel: '#c3cad3', ink: '#2b313b', glass: '#3b4554', wood: '#ecd5a8', oak: '#cda873', blue: '#7fa9ea', deep: '#5e8ad0', fold: '#b7cff6',
  cloth: '#aeb8c5', seat: '#c9d1db', skin: '#f3d3bb', tile: '#dde3e9', grout: '#c3cbd4', floor: '#f3cf5b', shade: '#f0c94e', seam: '#d9b23e', wall: '#fbfaf6', red: '#c8293a',
};
/** 색마다 입히는 무늬와, 실제 방처럼 보이는 차분한 색 */
const REAL: Record<string, [grain: Grain | null, color: string, rough?: number, metal?: number]> = {
  [C.wood]: ['wood', '#dcbd8f', 0.62], [C.oak]: ['wood', '#a97c4c', 0.6], [C.floor]: ['floor', '#e3b765', 0.48], [C.wall]: ['paper', '#f5f3ee', 0.95], [C.tile]: ['tile', '#dfe3e4', 0.28],
  [C.blue]: ['cloth', '#6b8fc4', 1], [C.fold]: ['cloth', '#c3d2e8', 1], [C.deep]: [null, '#587bb0', 1], [C.cloth]: ['cloth', '#8f9aa6', 1], [C.seat]: ['cloth', '#adb6bf', 1],
  [C.steel]: [null, '#b9bec4', 0.32, 0.7], [C.shell]: [null, '#dcdfe1', 0.5], [C.glass]: [null, '#20262e', 0.08, 0.2], [C.ink]: [null, '#26282c', 0.5], [C.white]: [null, '#f6f5f1'],
};
/** doors: 문짝. 문은 userData.leaf가 붙은 묶음이라 scene.ts가 돌리거나 민다. */
export type Size = { w: number; d: number; h: number; doors?: Leaf[] };
const leaf = (l: Leaf, i: number, z: number, parts: Mesh[]) => {
  const g = new Group();
  g.position.set(l.hinge, 0, z); parts.forEach((m) => { m.position.x -= l.hinge; m.position.z -= z; });
  g.add(...parts); g.userData.leaf = { ...l, i };
  return g;
};
/** 문짝 왼쪽 끝 */
const from = (l: Leaf) => (l.side > 0 ? l.hinge : l.hinge - l.len);

/** 모양과 재질을 만들고, 다 쓰면 한꺼번에 버린다. */
export class Kit {
  private shapes = new Set<BufferGeometry>();
  private paints = new Map<string, Material>();
  readonly skin = new Skin();
  paint(color: string, rough = 0.85) {
    const key = color + rough;
    if (!this.paints.has(key)) this.paints.set(key, this.mix(color, rough));
    return this.paints.get(key)!;
  }
  private mix(color: string, rough: number) {
    const [kind, tone, r = rough, metalness = 0] = REAL[color] ?? [null, color], map = kind && this.skin.grain(kind);
    return new MeshStandardMaterial({ color: tone, roughness: r, metalness, ...(map ? { map } : {}) });
  }
  /** 빛을 받지 않고 스스로 밝은 것. 창유리와 천장 등 */
  glow(color: string) { const key = `glow ${color}`; if (!this.paints.has(key)) this.paints.set(key, new MeshBasicMaterial({ color })); return this.paints.get(key)!; }
  /** 비치는 유리판 */
  clear(w: number, h: number, x: number, y: number, z: number) {
    if (!this.paints.has('clear')) this.paints.set('clear', new MeshBasicMaterial({ color: '#cfe6f3', transparent: true, opacity: 0.28, depthWrite: false }));
    const m = new Mesh(new BoxGeometry(w, h, 0.5), this.paints.get('clear')!); this.shapes.add(m.geometry); m.position.set(x + w / 2, y + h / 2, z); return m;
  }
  mesh(g: BufferGeometry, color: string, rough?: number) {
    this.shapes.add(g);
    const m = new Mesh(g, this.paint(color, rough)), kind = REAL[color]?.[0];
    m.castShadow = m.receiveShadow = true;
    if (kind) spread(g, kind);
    return m;
  }
  /** 왼쪽 아래 뒤 모서리가 x, y, z인 상자. r은 모서리를 둥글게 깎는 정도 */
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: string, r = 0, rough?: number) {
    const k = Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01), m = this.mesh(k > 0.15 ? rounded(w, h, d, k) : new BoxGeometry(w, h, d), color, rough);
    m.position.set(x + w / 2, y + h / 2, z + d / 2);
    return m;
  }
  /** 가운데가 x, z이고 y에서 위로 선 원기둥 */
  rod(r: number, h: number, x: number, y: number, z: number, color: string, top = r) {
    const m = this.mesh(new CylinderGeometry(top, r, h, 28), color);
    m.position.set(x, y + h / 2, z);
    return m;
  }
  /** 앞을 보는 동그란 판 */
  dial(r: number, t: number, x: number, y: number, z: number, color: string, rough?: number) {
    const m = this.mesh(new CylinderGeometry(r, r, t, 36), color, rough);
    m.rotation.x = Math.PI / 2; m.position.set(x, y, z + t / 2);
    return m;
  }
  ball(r: number, x: number, y: number, z: number, color: string) {
    const m = this.mesh(new SphereGeometry(r, 24, 18), color);
    m.position.set(x, y, z);
    return m;
  }
  /** z 방향으로 누운 알약 */
  pill(r: number, from: number, to: number, x: number, y: number, color: string, flat = 1) {
    const m = this.mesh(new CapsuleGeometry(r, Math.max(to - from - r * 2, 0.1), 8, 20), color);
    m.rotation.x = Math.PI / 2; m.scale.z = flat; m.position.set(x, y, (from + to) / 2);
    return m;
  }
  dispose() { this.shapes.forEach((g) => g.dispose()); this.paints.forEach((p) => p.dispose()); this.skin.dispose(); }
  /** 안 쓰게 된 모양을 바로 버린다. */
  drop(root: Object3D) { root.traverse((o) => { if (o instanceof Mesh && this.shapes.delete(o.geometry)) o.geometry.dispose(); }); }
  /** 움직이지 않는 조각을 재질별로 한 덩어리로 합친다. 그리는 횟수가 줄어 휴대폰에서도 매끄럽다. 문짝은 따로 움직여서 따로 합친다. */
  merge(root: Object3D) {
    const sets = new Map<string, { mesh: Mesh; parts: BufferGeometry[] }>(), old: Mesh[] = [];
    const walk = (o: Object3D, at: Matrix4) => {
      for (const c of o.children) {
        if (c.userData.leaf) { this.merge(c); continue; }
        c.updateMatrix(); const here = at.clone().multiply(c.matrix);
        if (c instanceof Mesh) {
          const m = c as Mesh<BufferGeometry, Material>, key = `${m.material.uuid} ${m.castShadow} ${m.receiveShadow}`, g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(here);
          if (!sets.has(key)) sets.set(key, { mesh: m, parts: [] });
          sets.get(key)!.parts.push(g); old.push(m);
        }
        walk(c, here);
      }
    };
    walk(root, new Matrix4());
    for (const m of old) { this.drop(m); m.removeFromParent(); }
    for (const { mesh, parts } of sets.values()) {
      const g = mergeGeometries(parts); parts.forEach((p) => p.dispose()); this.shapes.add(g);
      const one = new Mesh(g, mesh.material); one.castShadow = mesh.castShadow; one.receiveShadow = mesh.receiveShadow; root.add(one);
    }
  }
}
const times = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
const legs = (k: Kit, w: number, d: number, h: number, inset: number, r: number, color: string) =>
  [[inset, inset], [w - inset, inset], [inset, d - inset], [w - inset, d - inset]].map(([x, z]) => k.rod(r * 0.8, h, x, 0, z, color, r));

/** 침대 높이가 60cm를 넘으면 머리판 높이로 보고, 아니면 매트리스를 받치는 높이로 본다. */
export const bedTop = (h: number, mattress: number) => (h > 60 ? 30 : h) + mattress;
function bed(k: Kit, { w, d, h }: Size, thick: number) {
  const head = h > 60 ? 5 : 0, base = h > 60 ? 30 : h, top = base + thick, two = w >= 135, pw = two ? w * 0.42 : Math.min(58, w * 0.6);
  const pillows = (two ? [w * 0.27, w * 0.73] : [w / 2]).map((x) => { const p = k.box(pw, 11, 34, x - pw / 2, top - 1.5, head + 6, C.white, 5.4); p.rotation.x = 0.1; return p; });
  return [
    ...(head ? [k.box(w, h - 4, head, 0, 4, 0, C.wood, 2)] : []), ...legs(k, w, d, Math.max(base - 9, 2), 8, 3, C.oak), k.box(w, 9, d - head, 0, base - 9, head, C.wood, 2),
    k.box(w - 4, thick, d - head - 4, 2, base, head + 2, C.white, 6), ...pillows,
    k.box(w - 0.6, thick * 0.8, d - 61, 0.3, top + 2.4 - thick * 0.8, 60, C.blue, 6), k.box(w - 0.2, thick * 0.62, 17, 0.1, top + 3.6 - thick * 0.62, 57, C.fold, 5),
    ...times(Math.floor((d - 100) / 32), (i) => k.box(w - 16, 0.3, 0.7, 8, top + 2.25, 104 + i * 32, C.deep)),
  ];
}
/** 속이 빈 몸통. 문을 열면 안이 보인다. */
const hollow = (k: Kit, w: number, h: number, d: number, y: number, color: string, inner: string, t = 2.2) =>
  [k.box(w, h, t, 0, y, 0, inner), k.box(t, h, d, 0, y, 0, color), k.box(t, h, d, w - t, y, 0, color), k.box(w - t * 2, t, d, t, y, 0, color), k.box(w - t * 2, t, d, t, y + h - t, 0, color)];
/** 옷걸이에 걸린 옷 */
const clothes = (k: Kit, x: number, w: number, y: number, d: number) => times(Math.floor((w - 8) / 5.5), (i) => {
  const len = Math.min([62, 78, 54, 88, 66][i % 5], y - 24);
  return k.box(2.6, len, d * 0.62, x + 5 + i * 5.5, y - len, d * 0.16, [C.blue, C.white, C.cloth, C.ink, C.fold, C.white, C.floor][i % 7], 1.1);
});
function fridge(k: Kit, { w, d, h, doors = [] }: Size) {
  const cut = h > 95 ? h * 0.68 : h, front = d - 5.4, l = doors[0] ?? { hinge: 0, len: w, side: 1, slide: false }, grip = Math.min(34, cut * 0.4), door = (y: number, t: number) => [k.box(w, t, 5, 0, y, front + 0.4, C.white, 1.4, 0.5), k.box(w - 9, t - 8, 0.6, 4.5, y + 4, front, C.shell)];
  const deep = d - 12, shelves = [0.26, 0.5, 0.74].map((q) => cut * q);
  return [...hollow(k, w - 1, h - 3, d - 6, 3, C.steel, C.white, 3), k.box(w - 6, 3, d - 10, 3, 0, 3, C.ink), ...(cut < h ? [k.box(w - 6, 4, d - 7, 2.5, cut - 2, 0, C.white)] : []), ...shelves.map((y) => k.box(w - 7, 1, deep, 3, y, 3, C.steel)),
    ...shelves.flatMap((y, i) => times(3, (j) => k.rod(3.2, 9 + ((i + j) % 3) * 4, w * (0.24 + j * 0.25), y + 1, deep * 0.6, [C.blue, C.floor, C.white, C.fold][(i * 2 + j) % 4]))),
    leaf(l, 0, front, [...door(3, cut - 3.5), ...(cut < h ? [...door(cut + 0.5, h - cut - 0.5), k.box(1.6, 18, 1.8, w - 6, cut + 5, d - 0.4, C.steel, 0.7)] : []), k.box(1.6, grip, 1.8, w - 6, cut - 6 - grip, d - 0.4, C.steel, 0.7)])];
}
function washer(k: Kit, { w, d, h, doors = [] }: Size) {
  const y = h * 0.44, r = drum(w, h), f = d - 4, l = doors[0];
  const door = [k.dial(r, 2.6, w / 2, y, f + 0.3, C.steel, 0.4), k.dial(r * 0.78, 3.2, w / 2, y, f + 0.2, C.glass, 0.25), k.dial(r * 0.4, 3.6, w / 2, y, f + 0.2, '#55637a', 0.25)];
  return [k.box(w, h - 2, f, 0, 2, 0, C.white, 2.5, 0.5), k.box(w - 6, 2, f - 6, 3, 0, 3, C.ink), k.box(w - 3, 12, 0.8, 1.5, h - 15.5, f - 0.3, C.shell, 0.3), k.box(w * 0.3, 5, 0.6, w * 0.1, h - 12, f + 0.4, C.glass, 0.2, 0.3), k.dial(3.6, 1.8, w * 0.56, h - 9.5, f + 0.4, C.steel, 0.4),
    ...times(3, (i) => k.dial(1, 0.6, w * (0.7 + i * 0.08), h - 9.5, f + 0.4, C.ink)), k.dial(r * 0.94, 0.4, w / 2, y, f - 0.1, C.steel, 0.4), k.dial(r * 0.76, 0.3, w / 2, y, f + 0.05, C.ink), k.box(w - 8, 0.5, 0.4, 4, 13, f, C.steel), l ? leaf(l, 0, f, door) : door[0]];
}
function tv(k: Kit, { w, d, h }: Size) {
  const s = w * 0.585, low = h - s, r = Math.min(w, d) * 0.44, z = d / 2;
  return [k.rod(r, 3.2, w / 2, 2.4, z, C.white), ...times(5, (i) => k.ball(1.9, w / 2 + Math.sin(i * 1.257) * r * 0.78, 1.9, z + Math.cos(i * 1.257) * r * 0.78, C.ink)), k.rod(1.9, low + s * 0.5 - 5, w / 2, 5, z - 1.8, C.white), k.box(12, 12, 3, w / 2 - 6, low + s / 2 - 6, z - 2.4, C.shell, 1),
    k.box(w, s, 3, 0, low, z, C.white, 1.3), k.box(w - 2.4, s - 2.4, 0.6, 1.2, low + 1.2, z + 2.7, C.ink, 0.25, 0.3), k.box(w * 0.34, 1.4, 0.3, w * 0.33, low + s * 0.42, z + 3.2, C.blue)];
}
/** 문짝마다 칸 하나. 옷이 걸린 칸과 선반이 있는 칸이 번갈아 온다. */
const inside = (k: Kit, w: number, h: number, d: number, n: number) => times(n, (i) => {
  const c = w / n, x = i * c;
  return i % 3 === 2 ? [0.2, 0.36, 0.52, 0.68, 0.84].flatMap((q) => [k.box(c - 4, 1.6, d - 10, x + 2, h * q, 2, C.white), k.box(c * 0.6, 9, d * 0.5, x + c * 0.2, h * q + 1.6, 6, [C.blue, C.cloth, C.fold][Math.round(q * 10) % 3], 2)])
    : [k.box(c, 1.6, 1.6, x, h - 17, d * 0.44, C.steel), ...clothes(k, x, c, h - 19, d - 6)];
}).flat();
function wardrobe(k: Kit, { w, d, h, doors = [] }: Size) {
  const z = d - 2.4;
  return [k.box(w - 3, 6, d - 5, 1.5, 0, 1, C.oak), ...hollow(k, w, h - 6, z, 6, C.wood, C.white), ...inside(k, w, h, z, doors.length || 2),
    ...doors.map((l, i) => leaf(l, i, z, [k.box(l.len - 0.8, h - 7, 2.2, from(l) + 0.4, 6.5, z + 0.1, C.white, 0.5), k.box(1.3, 20, 1.5, l.side > 0 ? l.hinge + l.len - 5 : l.hinge - l.len + 3.7, h * 0.47, d - 0.2, C.ink, 0.6)]))];
}
/** 붙박이장. 천장까지 메운다. 미닫이는 문이 앞뒤로 엇갈리고, 여닫이는 문짝이 나란하다. */
function closet(k: Kit, { w, d, h, doors = [] }: Size) {
  const top = 9, tall = h - top - 5.5, z = d - 6.5, slide = doors[0]?.slide;
  return [...hollow(k, w, h, z, 0, C.shell, C.white, 3), k.box(w, top, 6.3, 0, h - top, z, C.shell), k.box(w, 5, 6.3, 0, 0, z, C.steel), k.box(3, h, 5, 0, 0, z, C.shell), k.box(3, h, 5, w - 3, 0, z, C.shell), ...inside(k, w, h - 6, z, doors.length || 2),
    ...doors.map((l, i) => { const x = from(l), at = slide ? z + (i % 2 ? 0.4 : 3.4) : d - 2.4;
      return leaf(l, i, slide ? at : d - 2.4, [k.box(l.len - (slide ? -1 : 0.8), tall, 2.3, x + (slide ? -0.5 : 0.4), 5.3, at, i % 2 ? C.white : slide ? '#f1ece1' : C.white, 0.3), slide ? k.box(2, 46, 0.5, i % 2 ? x + l.len - 6 : x + 4, 5 + tall * 0.4, at + 2.2, C.steel, 0.2) : k.box(1.3, 24, 1.5, l.side > 0 ? l.hinge + l.len - 5 : l.hinge - l.len + 3.7, h * 0.42, d - 0.3, C.ink, 0.6)]); })];
}
/** 못 쓰는 자리. 천장까지 선 기둥 */
const pillar = (k: Kit, { w, d, h }: Size) => [k.box(w, h, d, 0, 0, 0, C.shell), k.box(w + 1.2, 8, d + 1.2, -0.6, 0, -0.6, C.steel)];
function desk(k: Kit, { w, d, h }: Size) {
  const x = w * 0.24, lamp = w - 16, screen = k.box(32, 21, 1, x - 16, h + 0.6, d * 0.32, C.ink, 0.45, 0.35), cx = w / 2 - 21;
  screen.rotation.x = -0.24;
  return [k.box(w, 3, d, 0, h - 3, 0, C.wood, 1), ...legs(k, w, d, h - 3, 5, 1.9, C.ink), k.box(32, 1.3, 22, x - 16, h, d * 0.35, C.steel, 0.5), k.box(27, 0.3, 11, x - 13.5, h + 1.3, d * 0.39, C.ink), screen,
    k.rod(7, 1.4, lamp, h, 14, C.white), k.rod(0.8, 30, lamp, h + 1, 14, C.white), k.rod(8.5, 10, lamp, h + 27, 14, C.shade, 5), k.box(24, 2.4, 17, w - 36, h, d - 24, C.blue, 0.4), k.box(22, 2, 16, w - 35, h + 2.4, d - 23.5, C.white, 0.4),
    k.box(42, 5, 38, cx, 41, d - 24, C.seat, 2.4), k.box(40, 32, 4, cx + 1, 50, d + 12, C.seat, 1.9), ...[[4, 4], [38, 4], [4, 34], [38, 34]].map(([a, b]) => k.rod(1.3, b > 20 ? 52 : 41, cx + a, 0, d - 24 + b, C.ink))];
}
function sofa(k: Kit, { w, d, h }: Size) {
  const arm = 15, n = Math.max(1, Math.round((w - arm * 2) / 66)), c = (w - arm * 2) / n, side = Math.min(h - 8, 56), pillow = k.box(34, 34, 11, w - arm - 38, 45, 32, C.blue, 5);
  pillow.rotation.set(-0.28, 0, 0.1);
  return [...legs(k, w, d, 8, 10, 2.2, C.oak), k.box(w - 4, 24, d - 5, 2, 7, 2, C.cloth, 3), k.box(w - 6, h - 9, 21, 3, 9, 0, C.cloth, 6), ...times(n, (i) => k.box(c - 0.8, 15, d - 24, arm + c * i + 0.4, 29, 22, C.seat, 4.5)),
    ...times(n, (i) => { const b = k.box(c - 2, Math.max(h - 42, 18), 14, arm + c * i + 1, 41, 17, C.seat, 6); b.rotation.x = -0.14; return b; }), k.box(arm, side - 7, d - 1, 0, 7, 0.5, C.cloth, 5.5), k.box(arm, side - 7, d - 1, w - arm, 7, 0.5, C.cloth, 5.5), pillow];
}
/** 싱크대 위 찬장과 레인지후드. 뒷벽에 붙는다. */
export function cupboards(k: Kit, { w, d, h }: Size, sink: number) {
  const y = Math.max(sink + 55, Math.min(145, h - 60)), top = Math.min(h, y + 75), n = Math.max(1, Math.round(w / 45)), c = w / n;
  return [k.box(w, top - y, d - 2, 0, y, 0, C.shell), ...times(n, (i) => k.box(c - 0.6, top - y - 0.8, 2, i * c + 0.3, y + 0.4, d - 2, C.white, 0.3)), k.box(w, 1.6, 1, 0, y - 1.6, d - 6, C.steel, 0.2), k.box(w, y - sink, 0.8, 0, sink, 0, C.tile)];
}
/** 베란다로 나가는 미닫이 유리문 두 짝. 한 짝은 열어 둔 모습이라 드나들 수 있다. */
export const slider = (k: Kit, w: number, h: number) => {
  const p = w * 0.52, sash = (x: number, z: number) => [k.box(4, h - 6, 3, x, 3, z, C.white), k.box(4, h - 6, 3, x + p - 4, 3, z, C.white), k.box(p, 6, 3, x, 3, z, C.white), k.box(p, 4, 3, x, h - 7, z, C.white), k.clear(p - 8, h - 14, x + 4, 9, z + 1.2)];
  return [k.box(w, 3, 9, 0, 0, -4.5, C.white), k.box(w, 4, 9, 0, h - 4, -4.5, C.white), k.box(3, h, 9, 0, 0, -4.5, C.white), k.box(3, h, 9, w - 3, 0, -4.5, C.white), ...sash(w - p - 2, -3.2), ...sash(w - p - 6, 0.6)];
};
/** 싱크대 아래 세탁기. 문이 앞에 드러난다. */
const under = (k: Kit, x: number, d: number, h: number) => {
  const w = 59, r = 17, y = h * 0.44, mid = x + w / 2;
  return [k.box(w, h - 14, 3, x + 0.4, 9, d - 3, C.white, 0.6, 0.4), k.box(w - 4, 8, 0.6, x + 2, h - 15, d - 0.2, C.shell, 0.2), k.box(16, 4, 0.5, x + 5, h - 13, d + 0.3, C.glass, 0.2), k.dial(2.6, 1.4, x + w * 0.62, h - 11, d + 0.3, C.steel), k.dial(r + 3, 1.8, mid, y, d, C.steel, 0.4), k.dial(r, 2.4, mid, y, d, C.glass, 0.25), k.dial(r * 0.55, 2.8, mid, y, d, '#55637a', 0.25)];
};
export function counter(k: Kit, { w, d, h }: Size, built = false) {
  const free = built ? Math.max(w - 60, 0) : w, n = Math.max(1, Math.round(free / 45)), c = free / n, s = Math.min(44, w * 0.44), hob = Math.min(48, w - s - 20), z = d * 0.24, t = d * 0.54;
  return [k.box(w, 8, d - 7, 0, 0, 0, C.ink), k.box(w, h - 11.5, d - 3, 0, 8, 0, C.shell), ...times(n, (i) => k.box(c - 0.8, h - 14, 2, i * c + 0.4, 9, d - 3, C.white, 0.5)), ...times(n, (i) => k.box(c * 0.4, 1.2, 1.4, i * c + c * 0.3, h - 10, d - 1, C.steel, 0.5)), ...(built ? under(k, w - 60, d, h) : []),
    k.box(w, 3.5, d, 0, h - 3.5, 0, '#cfd6de', 0.6, 0.6), k.box(s, 0.5, t, 7, h - 0.1, z, C.white, 0.2), k.box(s - 4, 0.6, t - 4, 9, h, z + 2, '#8e9aa8', 0.25, 0.5), k.rod(1.3, 20, 7 + s / 2, h, z - 5, C.steel), k.box(2.2, 2, 15, 6 + s / 2, h + 18.5, z - 6, C.steel, 0.9),
    ...(hob > 16 ? [k.box(hob, 0.9, t + 3, w - hob - 6, h, z - 1.5, C.ink, 0.3, 0.3), ...(hob > 34 ? [0.29, 0.71] : [0.5]).map((q) => k.rod(Math.min(9, hob * 0.24), 0.4, w - hob - 6 + hob * q, h + 0.8, z + t / 2, '#5a6474'))] : [])];
}
function shelf(k: Kit, { w, d, h }: Size) {
  const n = Math.max(2, Math.round(h / 34)), step = (h - 2) / n, colors = [C.blue, C.white, C.cloth, C.ink, C.white, C.fold];
  return [k.box(2, h, d, 0, 0, 0, C.wood), k.box(2, h, d, w - 2, 0, 0, C.wood), k.box(w - 4, h, 1, 2, 0, 0, C.wood), ...times(n + 1, (i) => k.box(w - 4, 2, d, 2, i * step, 0, C.wood)),
    ...times(n, (i) => times(Math.floor((w - 12) / 6) - ((i * 3) % 5), (j) => (j * 7 + i * 3) % 9 === 4 ? null : k.box(4.6, step * (0.55 + ((i * 5 + j * 3) % 4) * 0.08), d * 0.66, 5 + j * 6, i * step + 2, 3, colors[(i * 2 + j) % 6], 0.3))).flat().filter((x) => x !== null)];
}
function rack(k: Kit, { w, d, h }: Size) {
  const pipe = (len: number, x: number, y: number, z: number, along: 'x' | 'z') => { const m = k.rod(0.8, len, 0, 0, 0, C.steel); m.rotation.set(along === 'z' ? Math.PI / 2 : 0, 0, along === 'x' ? Math.PI / 2 : 0); m.position.set(x, y, z); return m; };
  return [...[4, w - 4].flatMap((x) => [k.rod(0.9, h, x, 0, 2, C.steel), k.rod(0.9, h, x, 0, d - 2, C.steel), pipe(d - 4, x, 12, d / 2, 'z')]), ...times(7, (i) => pipe(w, w / 2, h - 1, 2 + ((d - 4) / 6) * i, 'x')), k.box(w * 0.26, 46, 1.6, w * 0.1, h - 46, d - 3, C.blue, 0.6), k.box(w * 0.26, 38, 1.6, w * 0.6, h - 38, d - 3, C.white, 0.6), k.box(w * 0.2, 42, 1.6, w * 0.38, h - 42, d * 0.42, C.fold, 0.6)];
}
const table = (k: Kit, { w, d, h }: Size) => [k.box(w, 3.2, d, 0, h - 3.2, 0, C.wood, 1.5), ...legs(k, w, d, h - 3, 8, 2.3, C.oak), k.rod(9, 1.2, w / 2, h, d * 0.24, C.white, 11), k.rod(9, 1.2, w / 2, h, d * 0.76, C.white, 11)];
function micro(k: Kit, { w, d, h }: Size) {
  const box = Math.min(28, h * 0.4), y = h - box, mw = w - 8;
  return [...legs(k, w, d, h - 2, 2, 1.4, C.ink), k.box(w, 2, d, 0, y - 2, 0, C.wood, 0.5), k.box(w, 2, d, 0, 10, 0, C.wood, 0.5), k.box(mw, box, d - 6, 4, y, 2, C.white, 1.4, 0.5), k.box(mw * 0.68, box - 6, 0.8, 6, y + 3, d - 4.2, C.glass, 0.3, 0.3), k.dial(2.4, 1.4, 4 + mw * 0.86, y + box * 0.35, d - 4.2, C.steel), k.box(mw * 0.14, 3, 0.6, 4 + mw * 0.79, y + box * 0.68, d - 4.2, C.glass)];
}
export const toilet = (k: Kit) => {
  const wide = (m: Mesh, z: number) => { m.scale.z = z; return m; };
  return [k.box(36, 34, 15, -18, 36, -25, C.white, 2.5, 0.4), k.box(38, 3, 17, -19, 69, -26, C.white, 1.2, 0.4), k.box(7, 0.8, 4, -3.5, 72, -19.5, C.steel, 0.3), k.box(22, 36, 18, -11, 0, -20, C.white, 4), wide(k.rod(11, 34, 0, 0, 8, C.white, 17), 1.25), wide(k.rod(18, 3, 0, 35, 8, C.white), 1.22), wide(k.rod(13.5, 0.8, 0, 37.6, 9, C.shell), 1.2)];
};
export const basin = (k: Kit) => [k.rod(6, 68, 0, 0, -6, C.white, 7), k.box(46, 14, 36, -23, 68, -18, C.white, 5, 0.4), k.box(34, 0.8, 21, -17, 81.6, -8, '#b9c3cf', 0.35), k.rod(1.3, 12, 0, 82, -13, C.steel), k.box(2.2, 2, 10, -1.1, 92, -14, C.steel, 0.9)];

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
    desk: () => desk(k, size), sofa: () => sofa(k, size), sink: () => counter(k, size), shelf: () => shelf(k, size), rack: () => rack(k, size), table: () => table(k, size), micro: () => micro(k, size), block: () => pillar(k, size),
  };
  g.add(...(Object.hasOwn(make, look) ? make[look]() : [k.box(w, h, d, 0, 0, 0, C.shell, 2)]));
  k.merge(g);
  return g;
}
