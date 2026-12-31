// 3D에 쓰는 색과 재질, 모양을 만들고 버리는 도구. 단위 cm.
import { BoxGeometry, BufferAttribute, CapsuleGeometry, Color, CylinderGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, type BufferGeometry, type Material, type Object3D } from 'three';
import type { Leaf } from '@/lib/doors.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Skin, spread, type Grain } from './look.ts';
import { frame, holed, loft, plate, rounded, soft, spin, tube, type P2, type P3 } from './shapes.ts';

export const C = {
  linen: '#cbbfab', pad: '#d8cdba', rust: '#b9654c', sage: '#b9c2b4', moss: '#8c9a86', green: '#5d7364', knob: '#b08a5b', paint: '#f3f1eb', board: '#f0eee8', iron: '#4a4c50', slate: '#9b978d', bath: '#c3cacb', metro: '#e9eeec', door: '#5f6b66', trim: '#ded7c8', chrome: '#c4c8ca', beech: '#c9a274', kraft: '#cdb891', cream: '#f1ede4',
  white: '#fdfdfb', shell: '#dfe4ea', steel: '#c3cad3', ink: '#2b313b', glass: '#3b4554', wood: '#ecd5a8', oak: '#cda873', blue: '#7fa9ea', deep: '#5e8ad0', fold: '#b7cff6',
  cloth: '#aeb8c5', seat: '#c9d1db', skin: '#f3d3bb', tile: '#dde3e9', grout: '#c3cbd4', floor: '#f3cf5b', shade: '#f0c94e', seam: '#d9b23e', wall: '#fbfaf6', red: '#c8293a',
};
/** 색마다 입히는 무늬와, 실제 방처럼 보이는 차분한 색 */
const REAL: Record<string, [grain: Grain | null, color: string, rough?: number, metal?: number]> = {
  [C.wood]: ['wood', '#dcbd8f', 0.62], [C.oak]: ['wood', '#a97c4c', 0.6], [C.floor]: ['floor', '#dcbd8e', 0.55], [C.wall]: ['paper', '#f5f3ee', 0.95], [C.tile]: ['tile', '#dfe3e4', 0.28],
  [C.blue]: ['cloth', '#6b8fc4', 1], [C.fold]: ['cloth', '#c3d2e8', 1], [C.deep]: [null, '#587bb0', 1], [C.cloth]: ['cloth', '#8f9aa6', 1], [C.seat]: ['cloth', '#adb6bf', 1],
  [C.steel]: [null, '#b9bec4', 0.32, 0.7], [C.shell]: [null, '#dcdfe1', 0.5], [C.glass]: [null, '#20262e', 0.08, 0.2], [C.ink]: [null, '#26282c', 0.5], [C.white]: [null, '#f6f5f1'],
  [C.linen]: ['cloth', '#cdc1ae', 1], [C.pad]: ['cloth', '#dbd1bf', 1], [C.rust]: ['cloth', '#b9654c', 1], [C.moss]: ['cloth', '#8c9a86', 1], [C.cream]: ['cloth', '#f1ede4', 1], [C.beech]: ['wood', '#cfa878', 0.6], [C.kraft]: [null, '#cdb891', 0.95],
  [C.chrome]: [null, '#c4c8ca', 0.25, 0.75], [C.iron]: [null, '#4a4c50', 0.45, 0.4], [C.slate]: ['tile', '#a7a399', 0.6], [C.bath]: ['tile', '#ccd2d2', 0.35], [C.metro]: ['metro', '#eef1ef', 0.2],
};
/** doors: 문짝. 문은 userData.leaf가 붙은 묶음이라 scene.ts가 돌리거나 민다. */
export type Size = { w: number; d: number; h: number; doors?: Leaf[] };
export const leaf = (l: Leaf, i: number, z: number, parts: Mesh[]) => {
  const g = new Group();
  g.position.set(l.hinge, 0, z); parts.forEach((m) => { m.position.x -= l.hinge; m.position.z -= z; });
  g.add(...parts); g.userData.leaf = { ...l, i };
  return g;
};
/** 문짝 왼쪽 끝 */
export const from = (l: Leaf) => (l.side > 0 ? l.hinge : l.hinge - l.len);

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
  /** 색은 모양에 담고, 무늬와 매끈함이 같은 것끼리 재질 하나를 같이 쓴다. 그래야 한꺼번에 그릴 수 있다. */
  private coat(color: string, rough: number, count: number): [Material, BufferAttribute] {
    const [kind, tone, r = rough, metal = 0] = REAL[color] ?? [null, color], even = [0.12, 0.35, 0.55, 0.85, 1].reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a)), key = `coat ${kind} ${even} ${metal > 0.3 ? 0.7 : 0}`;
    if (!this.paints.has(key)) this.paints.set(key, new MeshStandardMaterial({ vertexColors: true, roughness: even, metalness: metal > 0.3 ? 0.7 : 0, ...(kind ? { map: this.skin.grain(kind) } : {}) }));
    const c = new Color(tone), rgb = [c.r, c.g, c.b].map((v) => Math.round(v * 65535)), list = new Uint16Array(count * 3);
    for (let i = 0; i < list.length; i++) list[i] = rgb[i % 3];
    return [this.paints.get(key)!, new BufferAttribute(list, 3, true)];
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
    const [paint, tint] = this.coat(color, rough ?? 0.85, g.getAttribute('position').count), m = new Mesh(g, paint), kind = REAL[color]?.[0];
    g.setAttribute('color', tint);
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
  /** 만든 모양을 가운데가 x, y, z가 되게 놓는다. */
  at(g: BufferGeometry, color: string, x: number, y: number, z: number, rough?: number) { const m = this.mesh(g, color, rough); m.position.set(x, y, z); return m; }
  /** 옆모습이 둥근 네모인 판. 왼쪽 아래 뒤 모서리가 x, y, z. 두께 방향이 axis이고 옆모습 모서리는 r, 판의 가장자리는 e만큼 둥글다. */
  slab(axis: 'x' | 'y' | 'z', w: number, h: number, d: number, x: number, y: number, z: number, color: string, r: number, e = 0.3, rough?: number) {
    const [a, b, t] = axis === 'x' ? [d, h, w] : axis === 'y' ? [w, d, h] : [w, h, d], n = r > 4 ? 6 : r > 1 ? 4 : 2;
    return this.at(plate(axis, frame(a, b, r, n), t, Math.min(e, t / 2 - 0.02)), color, x + w / 2, y + h / 2, z + d / 2, rough);
  }
  /** 천이나 솜. 왼쪽 아래 뒤 모서리가 x, y, z */
  soft(w: number, h: number, d: number, x: number, y: number, z: number, color: string, r: number, o?: Parameters<typeof soft>[4]) { return this.at(soft(w, h, d, r, o), color, x + w / 2, y + h / 2, z + d / 2); }
  pipe(points: P3[], r: number, color: string, bend = 0, n = 10, top = r) { return this.mesh(tube(points, r, bend, n, top), color); }
  /** 가운데 축으로 돌린 모양을 x, z에 세운다. */
  spin(side: P2[], x: number, z: number, color: string, n = 24, rough?: number) { return this.at(spin(side, n), color, x, 0, z, rough); }
  /** 앞을 보게 눕힌, 돌린 모양. [반지름, 앞으로 나온 정도] */
  face(side: P2[], x: number, y: number, z: number, color: string, n = 36, rough?: number) { const m = this.at(spin(side, n), color, x, y, z, rough); m.rotation.x = Math.PI / 2; return m; }
  /** 가운데에 둥근 구멍이 난 앞판. cy는 구멍 가운데의 높이 */
  hole(w: number, h: number, r: number, x: number, y: number, z: number, cy: number, color: string, rough?: number) { return this.at(holed(w, h, r, cy - y - h / 2), color, x + w / 2, y + h / 2, z, rough); }
  /** 네모난 선. 뚜껑이나 서랍의 틈 */
  edge(w: number, h: number, x: number, y: number, z: number, color: string, t = 0.35) { return [this.box(w, t, 0.2, x, y, z, color), this.box(w, t, 0.2, x, y + h - t, z, color), this.box(t, h, 0.2, x, y, z, color), this.box(t, h, 0.2, x + w - t, y, z, color)]; }
  /** 높이마다 둥근 네모를 이어 붙인 모양. [높이, 가로, 깊이, 모서리, 가운데 z] */
  tower(rows: [y: number, w: number, d: number, r: number, z: number][], x: number, z: number, color: string, rough?: number, caps?: [boolean, boolean]) { return this.at(loft(rows.map(([y, w, d, r, c]) => frame(w, d, r, 5).map(([a, b]): P3 => [a, y, b + c])), caps), color, x, 0, z, rough); }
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
export const times = <T,>(n: number, f: (i: number) => T) => Array.from({ length: Math.max(0, n) }, (_, i) => f(i));
