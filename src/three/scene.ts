// 놓은 집을 입체로 그려서 둘러보고, 안을 걷고, 누워 본다. 살림은 제자리에 있고 문만 여닫는다. 화면 쪽 벽은 낮춰서 안이 보이게 하고, 바뀐 것이 있을 때만 다시 그린다. 단위 cm, 평면의 y가 z다.
import { BoxGeometry, BufferGeometry, Color, DirectionalLight, Euler, Float32BufferAttribute, Group, HemisphereLight, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Quaternion, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, type Object3D } from 'three';
import type { Home } from '@/lib/home.ts';
import type { Item, Placed, Rect } from '@/lib/layout.ts';
import { leavesOf, tipOf, toHome, type Opened } from '@/lib/doors.ts';
import { entrance, groundOf, pathTo, stepOn, type Ground, type Point } from '@/lib/walk.ts';
import { bathSpots, counterTurn, hallOf, inPart, wallsOf, within, zonesOfHome, type Wall } from '@/lib/walls.ts';
import { basin, bedTop, C, counter, cupboards, furniture, Kit, person, slider, toilet } from './furniture.ts';
import { spread } from './look.ts';

export type Shown = {
  home: Home; part: Rect; placed: Placed[]; items: Item[]; bad: Rect[]; ceiling: number; mattress: number; sink: number;
  doors: Record<string, Opened[]>; // 열어 둔 살림의 문이 열리는 각도
  lie: { tall: number; on: 'bed' } | { tall: number; on: Rect } | null;
  openable: string[]; tall: number; // 문이 있는 살림, 걸어 볼 사람의 키
};
/** out: 밖에서 집 전체 보기. walk: 안에 서서 걷기. lie: 침대에 누워 보기 */
export type Stand = 'out' | 'walk' | 'lie';
type Hooks = { tap: (id: string) => void; tags: () => Map<string, HTMLElement> };
type Eye = { x: number; y: number; z: number; yaw: number; pitch: number; fov: number };
export type Shot = { image: HTMLCanvasElement; width: number; height: number };

const LOW = 11, FOV = 26, WIDE = 66, PACE = 0.15, deg = Math.PI / 180; // PACE: 걷는 빠르기(cm/ms)
const hold = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const turnTo = (o: Object3D, r: Rect, turn: number) => {
  o.rotation.y = -turn * 90 * deg;
  o.position.set(turn === 1 || turn === 2 ? r.x + r.w : r.x, 0, turn === 2 || turn === 3 ? r.y + r.h : r.y);
};
const lines = (pts: number[], color: string) => new LineSegments(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(pts, 3)), new LineBasicMaterial({ color }));
const own = <T extends Object3D>(o: T) => { o.userData.own = true; return o; };
/** 다시 만들 것을 버린다. 살림은 Kit이 따로 버린다. */
const clear = (g: Group) => { g.traverse((o) => { if (o instanceof Mesh || o instanceof LineSegments) { o.geometry.dispose(); if (o.userData.own && !Array.isArray(o.material)) (o.material as MeshBasicMaterial).dispose(); } }); g.clear(); };

export class RoomScene {
  private gl: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 20, 9000);
  private sun = new DirectionalLight('#fff3df', 1.9);
  private shell = new Group(); private marks = new Group(); private people = new Group(); private things = new Group();
  private walls: { wall: Wall; body: Group; up: number }[] = [];
  private kit = new Kit(); private roomKit = new Kit(); private panes: { pane: Group; on: Group }[] = []; private shade = new Group(); private gate = new Group();
  private made = new Map<string, { key: string; group: Group; leaves: Group[] }>();
  private now: Shown | null = null; private homeKey = ''; private shownKey = ''; private stale = true; private sharp = 1; private pace = 16; private frame = 0; private last = 0;
  private az = 0.5; private tilt = 40 * deg; private zoom = 1; private goal: { az: number; tilt: number; zoom: number } | null = null; private touched = false;
  private w = 1; private h = 1;
  private pointers = new Map<number, { x: number; y: number }>();
  private press: { x: number; y: number; far: boolean } | null = null;
  private stand: Stand = 'out'; private mix = 0; // mix: 0이면 밖, 1이면 안
  private eye: Eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: WIDE }; private eyeTo: Eye = { ...this.eye };
  private ground: Ground | null = null; private groundKey = ''; private way: Point[] = []; private turning = false;
  private roof: Mesh | null = null; private wheeled = 0; private hovered = 0; private warm = false; private smooth = 0; private patience = 1000;
  private off = new AbortController();
  private ray = new Raycaster();

  constructor(private canvas: HTMLCanvasElement, private hooks: Hooks) {
    this.gl = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.gl.debug.checkShaderErrors = false; this.gl.shadowMap.enabled = true; this.gl.shadowMap.autoUpdate = false; this.gl.shadowMap.type = PCFShadowMap;
    this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(matchMedia('(pointer: coarse)').matches ? 1024 : 2048); this.sun.shadow.radius = 7; this.sun.shadow.normalBias = 1.2; this.sun.shadow.bias = -0.0004; this.sun.shadow.intensity = 0.75;
    const sky = new HemisphereLight('#fffdf8', '#f3e9da', 2.35); // 반사 환경은 쓰지 않는다. 그것을 준비하느라 처음 열 때 화면이 멈춘다
    this.gl.toneMapping = NeutralToneMapping;
    this.scene.add(sky, this.sun, this.sun.target, this.shell, this.shade, this.marks, this.people, this.things);
    const on = <K extends keyof HTMLElementEventMap>(t: K, f: (e: HTMLElementEventMap[K]) => void, passive = true) => canvas.addEventListener(t, f, { signal: this.off.signal, passive });
    on('pointerdown', this.down); on('pointermove', this.move); on('pointerup', this.up); on('pointercancel', this.cancel);
    canvas.addEventListener('webglcontextrestored', this.draw, { signal: this.off.signal });
    on('touchstart', (e) => { if (e.touches.length > 1) e.preventDefault(); }, false);
    on('wheel', this.wheel, false);
  }

  size(w: number, h: number) {
    if (!w || !h) return;
    this.w = w; this.h = h;
    this.gl.setPixelRatio(Math.min(devicePixelRatio, 2)); this.gl.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.draw();
  }

  show(s: Shown) {
    const all = JSON.stringify(s);
    if (all === this.shownKey) return;
    this.shownKey = all; this.stale = true;
    const key = JSON.stringify([s.home, s.ceiling, s.sink]), fresh = key !== this.homeKey;
    this.now = s;
    if (fresh) { this.homeKey = key; this.build(s); }
    const live = new Set(s.placed.map((p) => p.id));
    for (const [id, m] of this.made) if (!live.has(id)) { this.kit.drop(m.group); this.things.remove(m.group); this.made.delete(id); }
    for (const p of s.placed) {
      const it = s.items.find((i) => i.id === p.id);
      if (!it) continue;
      const look = it.look ?? it.id, h = Math.min(it.h ?? 75, look === 'closet' || look === 'block' ? s.ceiling : 1000), k = `${look} ${it.w} ${it.d} ${h} ${it.front} ${!!it.swing}`;
      let m = this.made.get(p.id);
      if (m?.key !== k) {
        if (m) { this.kit.drop(m.group); this.things.remove(m.group); }
        m = { key: k, group: furniture(this.kit, look, { w: it.w, d: it.d, h, doors: leavesOf({ ...it, h }) }, s.mattress), leaves: [] };
        const leaves = m.leaves;
        m.group.traverse((o) => { o.userData.id = p.id; if (o.userData.leaf) { o.userData.home = o.position.x; o.userData.open = 0; leaves.push(o as Group); } });
        this.made.set(p.id, m); this.things.add(m.group);
      }
      turnTo(m.group, p.rect, p.turn);
    }
    this.mark(s); this.lay(s);
    const floor = JSON.stringify([key, s.placed]);
    if (floor !== this.groundKey) { this.groundKey = floor; this.window(s); this.ground = groundOf(s.home, s.placed); if (this.stand !== 'out') this.enter(this.stand); }
    if (fresh && !this.touched) this.az = this.best(s);
    // 재질을 미리 준비해 두고 그린다. 그리면서 준비하면 처음 움직일 때 멈칫한다.
    if (!this.warm) { const go = () => { this.warm = true; this.draw(); }; this.gl.compileAsync(this.scene, this.camera).then(go, go); }
    this.draw();
  }

  /** 바닥, 벽, 문, 화장실과 싱크대 */
  private build(s: Shown) {
    const k = this.roomKit, { home, ceiling } = s, g = this.shell;
    k.dispose(); this.panes = []; clear(g); this.roomKit = new Kit();
    const kit = this.roomKit, slab = (r: Rect, color: string, top = 0) => { const m = kit.box(r.w, 5, r.h, r.x, top - 5, r.y, color); m.castShadow = false; spread(m.geometry, color === C.floor ? 'floor' : 'tile', { x: r.x + r.w / 2, z: r.y + r.h / 2 }); g.add(m); };
    const wet = home.wet.filter((x) => x.id !== 'kitchen'), hall = hallOf(home);
    for (const z of zonesOfHome(home)) {
      const isBath = wet.some((x) => x.id === 'bath' && x.x === z.x && x.y === z.y && x.w === z.w), n = z.notch;
      if (isBath) continue;
      if (home.doors.some((d) => d.glass && Math.abs(d.y - z.y - z.h) < 1 && d.x === z.x)) { slab(z, C.tile, -2); continue; }
      if (hall && z.x === hall.x && z.y === hall.y && z.w === hall.w && z.h === hall.h && home.wet.length > 1) { home.wet.filter((x) => x.id === 'kitchen').forEach((r) => slab(r, C.floor)); continue; }
      if (n) { slab({ x: z.x, y: z.y, w: z.w - n.w, h: n.h }, C.floor); slab({ x: z.x, y: z.y + n.h, w: z.w, h: z.h - n.h }, C.floor); } else slab(z, C.floor);
    }
    for (const r of wet) {
      slab(r, C.tile, r.id === 'entry' ? -4 : -1);
    }
    const put = (list: Object3D[], x: number, z: number, turn: number) => { const o = new Group(); o.add(...list); o.position.set(x, 0, z); o.rotation.y = -turn * 90 * deg; g.add(o); };
    for (const r of wet) if (r.id === 'bath') { const a = bathSpots(r, home); put(toilet(kit), a.toilet.x, a.toilet.y, a.toilet.turn); if (a.basin) put(basin(kit), a.basin.x, a.basin.y, a.basin.turn); }
    if (home.counter) { const c = home.counter, o = new Group(); o.add(...counter(kit, { w: Math.max(c.w, c.h), d: Math.min(c.w, c.h), h: s.sink }, home.built)); turnTo(o, c, counterTurn(c)); g.add(o); }
    // 열린 방문이 지나는 자리
    const arcs = home.doors.filter((d) => d.swing).flatMap((d) => Array.from({ length: 20 }, (_, i) => [i, i + 1].flatMap((j) => { const t = (j / 20) * 90 * deg, a = Math.cos(t) * d.len, b = Math.sin(t) * d.len; return d.down ? [d.x + a, 0.25, d.y + b] : [d.x + b, 0.25, d.y - a]; })).flat());
    kit.merge(g); this.gate = new Group();
    for (const d of home.doors) if (d.glass) { const o = new Group(); o.add(...slider(kit, d.len, ceiling - 1)); o.position.set(d.x, 0, d.y); this.gate.add(o); }
    kit.merge(this.gate); g.add(this.gate); g.add(own(lines(arcs, '#8c7a3c')));
    this.walls = wallsOf(home).filter((w) => w.door !== 'in').map((wall) => {
      const body = new Group(), part = (y: number, h: number, color: string) => { const m = kit.box(wall.w, h, wall.h, wall.x, y, wall.y, color); m.castShadow = false; body.add(m); return m; };
      if (wall.door) { const m = part(-4, 207, C.steel); if (wall.down) { m.scale.x = 0.5; } else m.scale.z = 0.5; part(203, ceiling - 203, C.wall); if (ceiling <= 204) body.children.pop(); }
      else part(-5, ceiling + 5, C.wall);
      if (!wall.door) { const base = kit.box(wall.w + (wall.down ? 2 : 0), 7, wall.h + (wall.down ? 0 : 2), wall.x - (wall.down ? 1 : 0), 0, wall.y - (wall.down ? 0 : 1), C.white); base.castShadow = false; body.add(base); }
      kit.merge(body);
      const cap = kit.box(wall.w, 1.2, wall.h, wall.x, ceiling, wall.y, C.ink); cap.castShadow = false; cap.name = 'cap'; body.add(cap);
      g.add(body);
      return { wall, body, up: -1 };
    });
    this.roof = kit.box(home.w, 2, home.h, 0, ceiling, 0, '#fbfaf7'); this.roof.castShadow = false; this.roof.receiveShadow = false; this.roof.visible = false; g.add(this.roof);
    for (const p of home.spaces) { const l = kit.box(58, 5, 58, p.x + p.room.w / 2 - 29, -6, p.y + p.room.h / 2 - 29, '#fffdf4', 4); l.position.set(p.x + p.room.w / 2 - home.w / 2, -4, p.y + p.room.h / 2 - home.h / 2); l.castShadow = false; l.material = kit.glow('#fffef8'); this.roof.add(l); }
    const r = Math.hypot(home.w, home.h) / 2 + 40, cx = home.w / 2, cz = home.h / 2, sc = this.sun.shadow.camera;
    this.sun.target.position.set(cx, 0, cz); this.sun.position.set(cx - r * 0.55, r * 1.9, cz + r * 0.75);
    sc.left = sc.bottom = -r * 1.05; sc.right = sc.top = r * 1.05; sc.near = 10; sc.far = r * 4; sc.updateProjectionMatrix();
  }

  /** 겹친 곳과 문이 지나는 자리. 비워 둘 자리는 위에서 놓는 그림에만 그린다. */
  private mark(s: Shown) {
    clear(this.marks);
    const flat = (r: Rect, h: number, color: string, opacity: number, top: boolean) => {
      const m = new Mesh(new BoxGeometry(r.w, h, r.h), new MeshBasicMaterial({ color, transparent: true, opacity, depthTest: !top, depthWrite: false }));
      m.position.set(r.x + r.w / 2, h / 2 + 0.3, r.y + r.h / 2); m.renderOrder = top ? 5 : 1; m.userData.own = true; this.marks.add(m);
    };
    const high = (r: Rect) => Math.max(20, ...s.placed.filter((p) => p.rect.x < r.x + r.w && r.x < p.rect.x + p.rect.w && p.rect.y < r.y + r.h && r.y < p.rect.y + p.rect.h).map((p) => this.top(p.id)).sort((a, b) => b - a).slice(1, 2));
    for (const b of s.bad) flat(b, high(b), C.red, 0.6, true);
    // 연 문이 지나는 자리. 걸리면 빨갛게 그린다.
    for (const p of s.placed) {
      const it = s.items.find((i) => i.id === p.id), open = s.doors[p.id];
      if (!it || !open) continue;
      leavesOf(it).forEach((l, i) => {
        if (l.slide) return;
        const at = Array.from({ length: 19 }, (_, j) => toHome(p, ...tipOf(l, it.d, j * 5))), m = lines(at.slice(1).flatMap((q, j) => [at[j][0], 0.7, at[j][1], q[0], 0.7, q[1]]), open[i].by ? C.red : '#6d5e2c');
        m.userData.own = true; this.marks.add(m);
      });
    }
  }
  /** 창문과 바닥에 드는 햇빛, 살림 밑 그늘. 창문은 큰 살림이 가리지 않는 바깥벽에 낸다. 실제 창문 자리가 아니라 방처럼 보이게 하는 그림이다. */
  private window(s: Shown) {
    const kit = this.roomKit;
    for (const { pane } of this.panes) { kit.drop(pane); pane.removeFromParent(); }
    this.panes = []; clear(this.shade);
    const flat = (w: number, h: number, x: number, y: number, z: number, o: ConstructorParameters<typeof MeshBasicMaterial>[0]) => { const g = new PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); const m = new Mesh(g, new MeshBasicMaterial({ transparent: true, depthWrite: false, ...o })); m.position.set(x, y, z); m.userData.own = true; this.shade.add(m); return m; };
    for (const z of zonesOfHome(s.home)) flat(z.w, z.h, z.x + z.w / 2, 0.1, z.y + z.h / 2, { map: kit.skin.corner(z.w, z.h) });
    for (const p of s.placed) flat(p.rect.w * 1.45, p.rect.h * 1.45, p.rect.x + p.rect.w / 2, 0.2, p.rect.y + p.rect.h / 2, { map: kit.skin.under(), opacity: 0.3 });
    const c = s.home.counter, back = c && this.walls.find(({ wall: w }) => !w.door && (c.h > c.w ? w.down && Math.abs(w.x + w.w - c.x) < 5 && w.y < c.y + c.h / 2 && w.y + w.h > c.y + c.h / 2 : !w.down && Math.abs(w.y - c.y - c.h) < 5 && w.x < c.x + c.w / 2 && w.x + w.w > c.x + c.w / 2));
    if (c && back && s.ceiling > 200) { const pane = new Group(), o = new Group(); o.add(...cupboards(kit, { w: Math.max(c.w, c.h), d: 33, h: s.ceiling }, s.sink)); turnTo(o, c.h > c.w ? { ...c, w: 33 } : { ...c, y: c.y + c.h - 33, h: 33 }, counterTurn(c)); pane.add(o); kit.merge(pane); back.body.add(pane); this.panes.push({ pane, on: back.body }); }
    const out = s.home.spaces.find((x) => x.id === 'balcony');
    for (const room of s.home.spaces) if (!out || room.id !== 'r1') this.sunny(s, { x: room.x, y: room.y, w: room.room.w, h: room.room.h });
  }
  private sunny(s: Shown, R: Rect) {
    const kit = this.roomKit, pane = new Group(), wide = 110, spots = this.walls.filter(({ wall: w }) => !w.door && w.low !== w.high).flatMap((entry) => {
      const w = entry.wall, near = w.down ? (w.high ? Math.abs(w.x + w.w - R.x) : Math.abs(w.x - R.x - R.w)) : (w.high ? Math.abs(w.y + w.h - R.y) : Math.abs(w.y - R.y - R.h));
      if (near > 2) return [];
      const from = Math.max(w.down ? w.y : w.x, w.down ? R.y : R.x) + 14, to = Math.min(w.down ? w.y + w.h : w.x + w.w, w.down ? R.y + R.h : R.x + R.w) - 14 - wide;
      return Array.from({ length: Math.max(0, Math.floor((to - from) / 10) + 1) }, (_, i) => {
        const at = from + i * 10, hidden = s.placed.reduce((n, p) => { const r = p.rect, touch = w.down ? (w.high ? r.x - R.x < 25 : R.x + R.w - r.x - r.w < 25) : (w.high ? r.y - R.y < 25 : R.y + R.h - r.y - r.h < 25), a = w.down ? r.y : r.x, b = a + (w.down ? r.h : r.w); return n + (touch && this.top(p.id) > 95 ? Math.max(0, Math.min(b, at + wide) - Math.max(a, at)) : 0); }, 0);
        return { entry, at, cost: hidden * 10 + Math.abs(at - (from + to) / 2) / 10 - (w.down ? 0 : 3) };
      });
    }).sort((a, b) => a.cost - b.cost);
    const best = spots[0];
    if (!best) return;
    const { wall: w } = best.entry, y = 95, high = Math.min(115, s.ceiling - y - 25), t = 3, box = (a: number, b: number, h: number, up: number, thick: number, color: string) => { const m = w.down ? kit.box(w.w + thick, h, b, w.x - thick / 2, up, a, color) : kit.box(b, h, w.h + thick, a, up, w.y - thick / 2, color); m.castShadow = false; pane.add(m); return m; };
    const glass = box(best.at + 3, wide - 6, high - 6, y + 3, 1, '#cfe6f7'); glass.material = kit.glow('#d6eaf8');
    for (const [a, b, h, up] of [[best.at, wide, 4, y], [best.at, wide, 4, y + high - 4], [best.at, 4, high, y], [best.at + wide - 4, 4, high, y], [best.at + wide / 2 - 2, 4, high, y]]) box(a, b, h, up, t, C.white);
    box(best.at - 4, wide + 8, 3, y - 3, 9, C.white);
    kit.merge(pane); best.entry.body.add(pane); this.panes.push({ pane, on: best.entry.body });
    // 바닥에 비스듬히 드는 햇빛
    const deep = Math.min(150, (w.down ? R.w : R.h) * 0.6), g = new PlaneGeometry(1, 1), side = w.high ? 1 : -1, lean = 34, c = [[best.at, 22], [best.at + wide, 22], [best.at + lean, 22 + deep], [best.at + wide + lean, 22 + deep]], pos = g.getAttribute('position');
    c.forEach(([a, d], i) => { const x = w.down ? (w.high ? R.x : R.x + R.w) + d * side : hold(a, R.x, R.x + R.w), z = w.down ? hold(a, R.y, R.y + R.h) : (w.high ? R.y : R.y + R.h) + d * side; pos.setXYZ(i, x, 0.35, z); });
    const ray = new Mesh(g, new MeshBasicMaterial({ map: kit.skin.light(), color: '#fff0c9', transparent: true, opacity: 0.5, depthWrite: false, side: 2 })); ray.userData.own = true; this.shade.add(ray);
  }
  private top(id: string) {
    const it = this.now!.items.find((i) => i.id === id), h = it?.h ?? 75;
    return it?.pin ? Math.min(h, this.now!.ceiling) : id === 'bed' ? Math.max(h, bedTop(h, this.now!.mattress) + 4) : h;
  }
  private lay(s: Shown) {
    this.kit.drop(this.people); this.people.clear();
    if (!s.lie) return;
    const o = new Group(), bed = s.placed.find((p) => p.id === 'bed'), it = s.items.find((i) => i.id === 'bed');
    if (s.lie.on === 'bed') {
      if (!bed || !it) return;
      const body = new Group(); body.add(...person(this.kit, s.lie.tall, true)); body.position.set(it.w / 2, bedTop(it.h ?? 35, s.mattress), 12 + ((it.h ?? 0) > 60 ? 4 : 0));
      o.add(body); turnTo(o, bed.rect, bed.turn);
    } else {
      const r = s.lie.on; o.add(...person(this.kit, s.lie.tall, false));
      if (r.w > r.h) { o.rotation.y = 90 * deg; o.position.set(r.x + 5, 0, r.y + r.h / 2); } else o.position.set(r.x + r.w / 2, 0, r.y + 5);
    }
    this.kit.merge(o); this.people.add(o);
    if (s.lie.on === 'bed') o.traverse((x) => { x.userData.id = 'bed'; });
  }

  // 보는 방향 ----------------------------------------------------------------
  /** 키 큰 살림이 뒤로 가는 방향 */
  private best({ home, placed: every, part }: Shown) {
    const placed = every.filter((p) => inPart(part, p));
    const cx = home.w / 2, cz = home.h / 2, r = Math.hypot(cx, cz);
    const cost = (a: number) => placed.reduce((sum, p) => sum + (Math.max(0, this.top(p.id) - 60) * Math.max(p.rect.w, p.rect.h) * ((p.rect.x + p.rect.w / 2 - cx) * Math.sin(a) + (p.rect.y + p.rect.h / 2 - cz) * Math.cos(a))) / r, 0);
    return [28, -28, 62, -62, 118, -118, 152, -152].map((d) => d * deg).reduce((a, b) => (cost(b) < cost(a) - 1 ? b : a));
  }
  private aimOut() {
    const { part, ceiling, home } = this.now!, whole = part.w === home.w && part.h === home.h, up = new Vector3(0, 1, 0);
    const back = new Vector3(Math.sin(this.az) * Math.cos(this.tilt), Math.sin(this.tilt), Math.cos(this.az) * Math.cos(this.tilt)), right = new Vector3().crossVectors(up, back).normalize(), over = new Vector3().crossVectors(back, right);
    const mid = new Vector3(part.x + part.w / 2, 0, part.y + part.h / 2), th = Math.tan((FOV * deg) / 2), tw = th * this.camera.aspect, pad = 8, pts: Vector3[] = [];
    for (const [x, z] of [[part.x - pad, part.y - pad], [part.x + part.w + pad, part.y - pad], [part.x - pad, part.y + part.h + pad], [part.x + part.w + pad, part.y + part.h + pad]]) {
      const far = (x - mid.x) * back.x + (z - mid.z) * back.z < 0;
      pts.push(new Vector3(x, -6, z), new Vector3(x, far ? ceiling + (whole ? 4 : 0) : 60, z));
    }
    // 네 귀퉁이가 다 들어오는 가장 가까운 거리를 찾고, 그림이 가운데 오게 옮긴다
    const at = mid.clone(); at.y = ceiling * 0.3;
    let far = 0;
    for (let i = 0; i < 6; i++) {
      far = Math.max(...pts.map((p) => { const v = p.clone().sub(at), depth = v.dot(back); return Math.max(Math.abs(v.dot(right)) / (tw * 0.95), Math.abs(v.dot(over)) / (th * 0.93)) + depth; }));
      const seen = (axis: Vector3, t: number) => pts.map((p) => { const v = p.clone().sub(at); return v.dot(axis) / ((far - v.dot(back)) * t); });
      const a = seen(right, tw), b = seen(over, th);
      at.addScaledVector(right, ((Math.max(...a) + Math.min(...a)) / 2) * far * tw).addScaledVector(over, ((Math.max(...b) + Math.min(...b)) / 2) * far * th);
    }
    this.camera.position.copy(at).addScaledVector(back, far / this.zoom); this.camera.lookAt(at);
  }
  private aim() {
    const c = this.camera, t = this.mix * this.mix * (3 - 2 * this.mix), e = this.eye, fov = FOV + (e.fov - FOV) * t, near = 20 - 16 * t;
    if (this.mix < 1) { if (c.fov !== FOV) { c.fov = FOV; c.updateProjectionMatrix(); } this.aimOut(); }
    if (t) { c.position.lerp(new Vector3(e.x, e.y, e.z), t); c.quaternion.slerp(new Quaternion().setFromEuler(new Euler(e.pitch, e.yaw, 0, 'YXZ')), t); }
    if (c.fov !== fov || c.near !== near) { c.fov = fov; c.near = near; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
    if (this.roof) this.roof.visible = this.mix > 0.5 && c.position.y < this.now!.ceiling;
    const people = this.mix < 0.5;
    this.gate.visible = !people; // 밖에서는 안이 보이게 벽과 함께 낮춘다
    if (this.people.visible !== people) { this.people.visible = people; this.stale = true; }
    // 한 방만 볼 때 밖에서는 그 방 살림만, 안에서는 문 너머 살림도 보인다
    for (const p of this.now!.placed) { const m = this.made.get(p.id), on = !people || inPart(this.now!.part, p); if (m && m.group.visible !== on) { m.group.visible = on; this.stale = true; } }
  }
  // 안에 들어가기 -------------------------------------------------------------
  private get inside() { return this.stand !== 'out'; }
  /** 서 있던 자리가 막혔으면 다시 현관 쪽에 선다. */
  enter(to: Stand) {
    const s = this.now, was = this.stand;
    if (!s) return;
    this.goal = null; this.way = []; this.stand = to;
    if (to === 'walk') {
      const g = this.ground!, tall = hold(s.tall - 12, 80, s.ceiling - 15), here = was === 'walk' && within(s.part, this.eyeTo.x, this.eyeTo.z) && stepOn(g, { x: this.eyeTo.x, y: this.eyeTo.z });
      const e = here ? null : entrance(s.home, g, s.part, s.placed, s.placed.filter((p) => this.top(p.id) > 110).map((p) => p.rect));
      if (e) this.eyeTo = { x: e.spot.x, y: tall, z: e.spot.y, yaw: Math.atan2(e.spot.x - e.look.x, e.spot.y - e.look.y), pitch: -12 * deg, fov: WIDE }; else this.eyeTo.y = tall;
    } else if (to === 'lie') {
      const p = s.placed.find((x) => x.id === 'bed'), it = s.items.find((x) => x.id === 'bed');
      if (!p || !it) { this.stand = 'out'; return; }
      const o = new Group(); turnTo(o, p.rect, p.turn); o.updateMatrixWorld();
      const v = o.localToWorld(new Vector3(it.w / 2, bedTop(it.h ?? 35, s.mattress) + 32, 24));
      this.eyeTo = { x: v.x, y: v.y, z: v.z, yaw: o.rotation.y + Math.PI, pitch: 6 * deg, fov: WIDE + 6 };
    }
    // 처음부터 누워 보기로 열면 밖을 거치지 않고 바로 안에서 시작한다
    const straight = calm() || !this.canvas.dataset.ready;
    if (!this.mix || straight) this.eye = { ...this.eyeTo };
    if (straight) this.mix = this.inside ? 1 : 0;
    this.canvas.style.touchAction = this.inside ? 'none' : ''; this.canvas.dataset.stand = this.stand;
    this.draw();
  }
  private turnEye(yaw: number, pitch: number, now = false) {
    const e = this.eyeTo; e.yaw += yaw; e.pitch = hold(e.pitch + pitch, -75 * deg, 85 * deg);
    if (now || calm()) { this.eye.yaw = e.yaw; this.eye.pitch = e.pitch; }
    this.draw();
  }
  /** 바닥의 한 곳까지 살림을 돌아서 걸어간다. */
  private walkTo(x: number, y: number) { this.way = pathTo(this.ground!, { x: this.eyeTo.x, y: this.eyeTo.z }, { x, y }); this.turning = true; this.draw(); }
  /** 보는 쪽으로 걷는다. 막히면 그 앞에서 멈춘다. */
  step(d: number) {
    if (this.stand !== 'walk') return;
    const from = this.way.at(-1) ?? { x: this.eyeTo.x, y: this.eyeTo.z }, { yaw } = this.eyeTo; let to = from;
    for (let i = 5; i <= Math.abs(d); i += 5) { const n = Math.sign(d) * i, p = { x: from.x - Math.sin(yaw) * n, y: from.y - Math.cos(yaw) * n }; if (!stepOn(this.ground!, p)) break; to = p; }
    if (to !== from) { this.way.push(to); this.turning = false; this.draw(); }
  }
  private stride(dt: number) {
    const e = this.eyeTo; let left = calm() ? Infinity : dt * PACE;
    while (this.way.length && left > 0) {
      const p = this.way[0], dx = p.x - e.x, dz = p.y - e.z, d = Math.hypot(dx, dz);
      if (d <= left) { e.x = p.x; e.z = p.y; left -= d; this.way.shift(); } else { e.x += (dx / d) * left; e.z += (dz / d) * left; left = 0; }
      if (this.turning && d > 12) { const want = Math.atan2(-dx, -dz) - e.yaw; e.yaw += Math.atan2(Math.sin(want), Math.cos(want)) * Math.min(1, dt / 260); }
    }
  }
  private get view() { return this.goal ?? { az: this.az, tilt: this.tilt, zoom: this.zoom }; }
  spin(d: number) { if (this.inside) { this.turnEye(-d * deg, 0); return; } const g = this.view; this.go({ az: Math.round((g.az + d * deg) / (15 * deg)) * 15 * deg, tilt: g.tilt, zoom: g.zoom }); }
  lift(d: number) { if (this.inside) { this.turnEye(0, d * deg); return; } const g = this.view; this.go({ az: g.az, zoom: g.zoom, tilt: Math.min(78 * deg, Math.max(14 * deg, g.tilt + d * deg)) }); }
  scale(f: number, now = false) {
    if (this.inside) { this.eyeTo.fov = hold(this.eyeTo.fov / f, 28, 82); if (now || calm()) this.eye.fov = this.eyeTo.fov; this.draw(); return; }
    const g = this.view, zoom = Math.min(3, Math.max(0.8, g.zoom * f)); if (now) { this.zoom = zoom; this.draw(); } else this.go({ az: g.az, tilt: g.tilt, zoom });
  }
  private wheel = (e: WheelEvent) => {
    // 더 커지거나 작아질 수 없을 때 새로 굴리면 화면을 넘긴다
    const by = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), out = by > 0, z = this.view.zoom, f = this.eyeTo.fov;
    const end = this.inside ? (out ? f >= 82 : f <= 28) : out ? z <= 0.8 : z >= 3, fresh = e.timeStamp - this.wheeled > 600;
    if (end && fresh && !e.ctrlKey) return;
    this.wheeled = e.timeStamp; e.preventDefault();
    if (!by) return;
    this.touched = true; this.scale(Math.exp(-by * (e.ctrlKey ? 0.01 : 0.0016)), Math.abs(by) < 40);
  };
  private go(to: { az: number; tilt: number; zoom: number }) {
    this.touched = true;
    if (calm()) Object.assign(this, to); else this.goal = to;
    this.draw();
  }

  // 누르기와 밀기 -------------------------------------------------------------
  private aimRay(x: number, y: number) { const b = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new Vector2(((x - b.x) / b.width) * 2 - 1, 1 - ((y - b.y) / b.height) * 2), this.camera); }
  /** 그 자리에 있는 살림. 안에서는 벽에 가린 것을 빼고, 바닥이면 걸어갈 자리를 준다. */
  private hit(x: number, y: number): { id: string | null; at: Vector3 | null } {
    this.aimRay(x, y);
    const got = this.ray.intersectObjects(this.inside ? [this.things, this.shell] : [this.things, this.people], true).find((h) => !((h.object as Mesh).material as { transparent?: boolean }).transparent && (this.inside || h.object.userData.id) && (h.object.userData.id ? this.made.get(h.object.userData.id)?.group.visible !== false : true));
    return { id: got?.object.userData.id ?? null, at: got?.point ?? null };
  }
  private down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    this.canvas.setPointerCapture(e.pointerId); this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size > 1) { this.press = null; return; }
    this.press = { x: e.clientX, y: e.clientY, far: false }; this.goal = null;
  };
  private move = (e: PointerEvent) => {
    const was = this.pointers.get(e.pointerId);
    if (!was) {
      if (e.pointerType === 'mouse' && e.timeStamp - this.hovered > 60) { this.hovered = e.timeStamp; const { id, at } = this.hit(e.clientX, e.clientY); this.canvas.style.cursor = (id && this.now?.openable.includes(id)) || (this.stand === 'walk' && at && at.y < 3) ? 'pointer' : 'grab'; }
      return;
    }
    const next = { x: e.clientX, y: e.clientY };
    if (this.pointers.size === 2) {
      const other = [...this.pointers].find(([id]) => id !== e.pointerId)![1], gap = (p: { x: number; y: number }) => Math.hypot(p.x - other.x, p.y - other.y);
      this.pointers.set(e.pointerId, next); this.touched = true; this.scale(gap(next) / Math.max(gap(was), 1), true); return;
    }
    if (this.press && !this.press.far && Math.hypot(next.x - this.press.x, next.y - this.press.y) < 6) return;
    if (this.press) this.press.far = true;
    this.pointers.set(e.pointerId, next); this.canvas.style.cursor = e.pointerType === 'mouse' ? 'grabbing' : '';
    const dx = (next.x - was.x) / this.w, dy = (next.y - was.y) / this.h;
    if (this.inside) { this.turning = false; this.turnEye(dx * this.eye.fov * this.camera.aspect * deg, dy * this.eye.fov * deg, true); return; }
    this.touched = true; this.az -= dx * 200 * deg; this.tilt = hold(this.tilt + dy * 110 * deg, 14 * deg, 78 * deg); this.draw();
  };
  private up = (e: PointerEvent) => {
    if (this.press && !this.press.far && this.pointers.size === 1) {
      const { id, at } = this.hit(e.clientX, e.clientY);
      if (id && this.now!.openable.includes(id)) this.hooks.tap(id);
      else if (this.stand === 'walk' && at && at.y < 3) this.walkTo(at.x, at.z);
    }
    this.cancel(e);
  };
  private cancel = (e: PointerEvent) => { this.pointers.delete(e.pointerId); this.press = null; this.canvas.style.cursor = ''; this.draw(); };

  // 그리기 --------------------------------------------------------------------
  draw = () => { if (!this.frame && this.now && this.warm) this.frame = requestAnimationFrame(this.tick); };
  private tick = (t: number) => {
    this.frame = 0;
    if (!this.now) return;
    const before = this.last, dt = Math.min(50, t - this.last || 16), k = 1 - Math.exp(-dt / 70);
    this.last = t;
    let more = false;
    if (this.goal) {
      const g = this.goal; let near = true;
      for (const p of ['az', 'tilt', 'zoom'] as const) { this[p] += (g[p] - this[p]) * k; if (Math.abs(g[p] - this[p]) > 0.002) near = false; }
      if (near) { Object.assign(this, g); this.goal = null; } else more = true;
    }
    const to = this.inside ? 1 : 0;
    if (this.mix !== to) { this.mix = calm() ? to : hold(this.mix + (to ? dt : -dt) / 900, 0, 1); more = true; }
    if (this.mix) {
      if (this.way.length) { this.stride(dt); more = true; }
      const q = 1 - Math.exp(-dt / 90);
      for (const p of ['x', 'y', 'z', 'yaw', 'pitch', 'fov'] as const) { const d = this.eyeTo[p] - this.eye[p]; if (Math.abs(d) < (p === 'yaw' || p === 'pitch' ? 0.001 : 0.1)) this.eye[p] = this.eyeTo[p]; else { this.eye[p] += d * q; more = true; } }
    }
    this.aim();
    const { x, z } = this.camera.position;
    for (const w of this.walls) {
      const { wall } = w, front = wall.down ? x > wall.x + wall.w / 2 : z > wall.y + wall.h / 2, high = this.inside || (front ? !wall.low : !wall.high), to = high ? 1 : 0;
      if (w.up < 0 || calm()) w.up = to; else if (w.up !== to) { w.up += (to - w.up) * k; if (Math.abs(to - w.up) < 0.01) w.up = to; else more = true; }
      const c = this.now.ceiling, tall = (LOW + 5 + (c - LOW) * w.up) / (c + 5);
      for (const p of this.panes) if (p.on === w.body) p.pane.visible = w.up > 0.6;
      w.body.visible = !(wall.door && w.up < 0.02); w.body.scale.y = tall; w.body.position.y = -5 + 5 * tall;
      const cap = w.body.getObjectByName('cap')!; cap.scale.y = 1 / tall; cap.visible = this.mix < 0.5;
    }
    for (const [id, m] of this.made) for (const g of m.leaves) {
      const { i, side, len, slide } = g.userData.leaf, open = this.now.doors[id]?.[i], to = open ? (slide ? (side > 0 && g.parent!.children.some((o) => o.userData.leaf?.i === i + 1) ? 1 : 0) : open.angle / 90) : 0;
      if (calm()) g.userData.open = to; else if (g.userData.open !== to) { this.stale = true; g.userData.open += (to - g.userData.open) * k * 0.6; if (Math.abs(to - g.userData.open) < 0.004) g.userData.open = to; else more = true; }
      if (slide) g.position.x = g.userData.home + g.userData.open * len * 0.94; else g.rotation.y = -side * g.userData.open * 90 * deg;
      const bad = !!open?.by && g.userData.open === to;
      if (bad !== !!g.userData.bad) { g.userData.bad = bad; g.traverse((o) => { if (o instanceof Mesh) { o.userData.was ??= o.material; o.material = bad ? this.kit.paint('#e8707c') : o.userData.was; } }); }
    }
    this.gl.shadowMap.needsUpdate = this.stale; this.stale = false;
    this.focus(more || this.pointers.size > 0, t - before);
    this.gl.render(this.scene, this.camera);
    this.names();
    if (more) this.draw();
  };
  /** 움직이는 동안 느려지면 잠깐 덜 선명하게 그리고, 멈추면 다시 선명하게 그린다. */
  private focus(moving: boolean, gap: number) {
    if (moving && gap < 200) {
      this.pace += (gap - this.pace) * 0.15;
      this.smooth = this.pace < 17.6 ? this.smooth + gap : 0;
      if (this.pace > 22) { this.sharp = Math.max(0.5, this.sharp - 0.1); this.pace = 18; this.patience *= 2; }
      // 다시 빨라지면 되돌린다. 오르내리지 않게, 느려질 때마다 더 오래 지켜본다
      else if (this.sharp < 1 && this.smooth > this.patience) { this.sharp = Math.min(1, this.sharp + 0.1); this.smooth = 0; }
    }
    const full = Math.min(devicePixelRatio, 2), want = moving ? Math.max(Math.min(full, 1), full * this.sharp) : full;
    if (Math.abs(this.gl.getPixelRatio() - want) > 0.01) this.gl.setPixelRatio(want);
  }
  /** 살림 위의 한 점이 화면 어디에 오는지 */
  private spots() {
    return this.now!.placed.map((p) => {
      const v = new Vector3(p.rect.x + p.rect.w / 2, this.top(p.id) + 3, p.rect.y + p.rect.h / 2);
      if (p.id === 'bed') { const s = 0.24, t = p.turn; v.x += t === 1 ? -p.rect.w * s : t === 3 ? p.rect.w * s : 0; v.z += t === 0 ? p.rect.h * s : t === 2 ? -p.rect.h * s : 0; v.y = bedTop(this.now!.items.find((i) => i.id === 'bed')?.h ?? 35, this.now!.mattress) + 4; }
      const behind = v.clone().sub(this.camera.position).dot(this.camera.getWorldDirection(new Vector3())) < 0;
      v.project(this.camera);
      return { id: p.id, x: ((behind ? -v.x : v.x) * 0.5 + 0.5) * this.w, y: ((1 - v.y) / 2) * this.h };
    });
  }
  /** 문 단추를 살림 위에 맞춰 둔다. 보이지 않다가 키보드로 옮겨 오면 보인다. */
  private names() {
    if (!this.canvas.dataset.ready) this.canvas.dataset.ready = '1';
    const tags = this.hooks.tags(), on = document.activeElement;
    if (![...tags.values()].some((el) => el === on)) return; // 보이지 않을 때 자리를 재면 그때마다 느려진다
    for (const s of this.spots()) {
      const el = tags.get(s.id);
      if (el !== on || !el) continue;
      const w = el.offsetWidth / 2, h = el.offsetHeight;
      el.style.transform = `translate(${hold(s.x, w + 2, this.w - w - 2) - w}px, ${hold(s.y, h + 2, this.h - 2) - h}px)`;
    }
  }
  /** 저장할 그림. 흰 바탕에 지금 보는 방향 그대로 */
  shot(): Shot {
    const image = document.createElement('canvas');
    this.gl.setPixelRatio(Math.max(2, 1400 / this.w)); this.gl.setSize(this.w, this.h, false);
    const clearTo = this.gl.getClearColor(new Color()), alpha = this.gl.getClearAlpha();
    this.gl.setClearColor('#f1f3f6', 1); this.gl.render(this.scene, this.camera);
    image.width = this.canvas.width; image.height = this.canvas.height; image.getContext('2d')!.drawImage(this.canvas, 0, 0);
    this.gl.setClearColor(clearTo, alpha); this.size(this.w, this.h);
    return { image, width: this.w, height: this.h };
  }
  dispose() {
    cancelAnimationFrame(this.frame); this.now = null; this.off.abort(); this.kit.dispose(); this.roomKit.dispose(); clear(this.marks); clear(this.shade); this.scene.environment?.dispose();
    this.gl.dispose(); this.gl.forceContextLoss();
  }
}
