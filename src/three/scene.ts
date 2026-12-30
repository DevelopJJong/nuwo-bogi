// 놓은 집을 입체로 그린다. 화면 쪽 벽은 낮춰서 안이 보이게 하고, 바뀐 것이 있을 때만 다시 그린다. 단위 cm, 평면의 y가 z다.
import { BoxGeometry, BufferGeometry, Color, DirectionalLight, EdgesGeometry, Float32BufferAttribute, Group, HemisphereLight, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, Plane, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, type Object3D } from 'three';
import type { Home } from '@/lib/home.ts';
import type { Item, Placed, Rect } from '@/lib/layout.ts';
import { leavesOf, tipOf, toHome, type Opened } from '@/lib/doors.ts';
import { bathSpots, counterTurn, hallOf, wallsOf, zonesOfHome, type Wall } from '@/lib/walls.ts';
import { basin, bedTop, C, counter, furniture, Kit, person, toilet } from './furniture.ts';

export type Shown = {
  home: Home; part: Rect; placed: Placed[]; items: Item[]; zones: Record<string, Rect[]>; bad: Rect[]; ceiling: number; mattress: number; sink: number;
  doors: Record<string, Opened[]>; // 열어 둔 살림의 문이 열리는 각도
  lie: { tall: number; on: 'bed' } | { tall: number; on: Rect } | null; selected: string | null;
};
type Hooks = { select: (id: string | null) => void; move: (id: string, x: number, y: number) => void; face: (rad: number) => void; tags: () => Map<string, HTMLElement> };
export type Shot = { image: HTMLCanvasElement; width: number; height: number; labels: { id: string; x: number; y: number }[] };

const LOW = 11, FOV = 26, deg = Math.PI / 180;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const turnTo = (o: Object3D, r: Rect, turn: number) => {
  o.rotation.y = -turn * 90 * deg;
  o.position.set(turn === 1 || turn === 2 ? r.x + r.w : r.x, 0, turn === 2 || turn === 3 ? r.y + r.h : r.y);
};
const lines = (pts: number[], color: string) => new LineSegments(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(pts, 3)), new LineBasicMaterial({ color }));
/** 다시 만들 것을 버린다. 살림은 Kit이 따로 버린다. */
const clear = (g: Group) => { g.traverse((o) => { if (o instanceof Mesh || o instanceof LineSegments) { o.geometry.dispose(); if (o.userData.own) (o.material as MeshBasicMaterial).dispose(); } }); g.clear(); };

export class RoomScene {
  private gl: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 20, 9000);
  private sun = new DirectionalLight('#fffaf0', 1.55);
  private shell = new Group(); private marks = new Group(); private people = new Group(); private things = new Group();
  private walls: { wall: Wall; body: Group; up: number }[] = [];
  private kit = new Kit(); private roomKit = new Kit();
  private made = new Map<string, { key: string; group: Group; leaves: Group[] }>();
  private now: Shown | null = null; private homeKey = ''; private frame = 0; private last = 0;
  private az = 0.5; private tilt = 40 * deg; private zoom = 1; private goal: { az: number; tilt: number; zoom: number } | null = null; private touched = false;
  private w = 1; private h = 1;
  private pointers = new Map<number, { x: number; y: number }>();
  private hold: { id: string; dx: number; dz: number } | null = null; private press: { x: number; y: number; far: boolean } | null = null;
  private off = new AbortController();
  private ray = new Raycaster();

  constructor(private canvas: HTMLCanvasElement, private hooks: Hooks) {
    this.gl = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = PCFShadowMap;
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.radius = 5; this.sun.shadow.normalBias = 1.2; this.sun.shadow.bias = -0.0004; this.sun.shadow.intensity = 0.55;
    this.scene.add(new HemisphereLight('#ffffff', '#f0ede6', 2.05), this.sun, this.sun.target, this.shell, this.marks, this.people, this.things);
    const on = <K extends keyof HTMLElementEventMap>(t: K, f: (e: HTMLElementEventMap[K]) => void, passive = true) => canvas.addEventListener(t, f, { signal: this.off.signal, passive });
    on('pointerdown', this.down); on('pointermove', this.move); on('pointerup', this.up); on('pointercancel', this.cancel);
    canvas.addEventListener('webglcontextrestored', this.draw, { signal: this.off.signal });
    // 고른 살림을 손가락으로 끌 때는 화면이 넘어가지 않게 한다
    on('touchstart', (e) => { const t = e.touches[0]; if (e.touches.length > 1 || (this.now?.selected && this.hit(t.clientX, t.clientY) === this.now.selected)) e.preventDefault(); }, false);
    on('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); this.scale(Math.exp(-e.deltaY * 0.01), true); }, false);
  }

  size(w: number, h: number) {
    if (!w || !h) return;
    this.w = w; this.h = h;
    this.gl.setPixelRatio(Math.min(devicePixelRatio, 2)); this.gl.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.draw();
  }

  show(s: Shown) {
    const key = JSON.stringify([s.home, s.ceiling, s.sink]), fresh = key !== this.homeKey;
    this.now = s;
    if (fresh) { this.homeKey = key; this.build(s); }
    const live = new Set(s.placed.map((p) => p.id));
    for (const [id, m] of this.made) if (!live.has(id)) { this.things.remove(m.group); this.made.delete(id); }
    for (const p of s.placed) {
      const it = s.items.find((i) => i.id === p.id);
      if (!it) continue;
      const look = it.look ?? it.id, h = Math.min(it.h ?? 75, look === 'closet' || look === 'block' ? s.ceiling : 1000), k = `${look} ${it.w} ${it.d} ${h} ${it.front} ${!!it.swing}`;
      let m = this.made.get(p.id);
      if (m?.key !== k) {
        if (m) this.things.remove(m.group);
        m = { key: k, group: furniture(this.kit, look, { w: it.w, d: it.d, h, doors: leavesOf({ ...it, h }) }, s.mattress), leaves: [] };
        const leaves = m.leaves;
        m.group.traverse((o) => { o.userData.id = p.id; if (o.userData.leaf) { o.userData.home = o.position.x; o.userData.open = 0; leaves.push(o as Group); } });
        this.made.set(p.id, m); this.things.add(m.group);
      }
      turnTo(m.group, p.rect, p.turn);
    }
    this.mark(s); this.lay(s);
    if (fresh && !this.touched) { this.az = this.best(s); this.hooks.face(this.az); }
    this.draw();
  }

  /** 바닥, 벽, 문, 화장실과 싱크대 */
  private build(s: Shown) {
    const k = this.roomKit, { home, ceiling } = s, g = this.shell;
    k.dispose(); clear(g); this.roomKit = new Kit();
    const kit = this.roomKit, slab = (r: Rect, color: string, top = 0) => { const m = kit.box(r.w, 5, r.h, r.x, top - 5, r.y, color); m.castShadow = false; g.add(m); };
    const wet = home.wet.filter((x) => x.id !== 'kitchen'), hall = hallOf(home), seams: number[] = [], grout: number[] = [];
    for (const z of zonesOfHome(home)) {
      const isBath = wet.some((x) => x.id === 'bath' && x.x === z.x && x.y === z.y && x.w === z.w), n = z.notch;
      if (isBath) continue;
      if (hall && z.x === hall.x && z.y === hall.y && z.w === hall.w && z.h === hall.h && home.wet.length > 1) { home.wet.filter((x) => x.id === 'kitchen').forEach((r) => slab(r, C.floor)); continue; }
      if (n) { slab({ x: z.x, y: z.y, w: z.w - n.w, h: n.h }, C.floor); slab({ x: z.x, y: z.y + n.h, w: z.w, h: z.h - n.h }, C.floor); } else slab(z, C.floor);
      for (let x = 90; x < z.w; x += 90) seams.push(z.x + x, 0.15, z.y + (n && x > z.w - n.w ? n.h : 0), z.x + x, 0.15, z.y + z.h);
    }
    for (const r of wet) {
      const y = r.id === 'entry' ? -4 : -1;
      slab(r, C.tile, y);
      if (r.id === 'bath') { for (let x = 30; x < r.w; x += 30) grout.push(r.x + x, y + 0.15, r.y, r.x + x, y + 0.15, r.y + r.h); for (let z = 30; z < r.h; z += 30) grout.push(r.x, y + 0.15, r.y + z, r.x + r.w, y + 0.15, r.y + z); }
    }
    const put = (list: Object3D[], x: number, z: number, turn: number) => { const o = new Group(); o.add(...list); o.position.set(x, 0, z); o.rotation.y = -turn * 90 * deg; g.add(o); };
    for (const r of wet) if (r.id === 'bath') { const a = bathSpots(r, home); put(toilet(kit), a.toilet.x, a.toilet.y, a.toilet.turn); if (a.basin) put(basin(kit), a.basin.x, a.basin.y, a.basin.turn); }
    if (home.counter) { const c = home.counter, o = new Group(); o.add(...counter(kit, { w: Math.max(c.w, c.h), d: Math.min(c.w, c.h), h: s.sink })); turnTo(o, c, counterTurn(c)); g.add(o); }
    // 열린 방문이 지나는 자리
    const arcs = home.doors.filter((d) => d.swing).flatMap((d) => Array.from({ length: 20 }, (_, i) => [i, i + 1].flatMap((j) => { const t = (j / 20) * 90 * deg, a = Math.cos(t) * d.len, b = Math.sin(t) * d.len; return d.down ? [d.x + a, 0.25, d.y + b] : [d.x + b, 0.25, d.y - a]; })).flat());
    g.add(lines(seams, C.seam), lines(grout, C.grout), lines(arcs, '#8c7a3c'));
    this.walls = wallsOf(home).filter((w) => w.door !== 'in').map((wall) => {
      const body = new Group(), part = (y: number, h: number, color: string) => { const m = kit.box(wall.w, h, wall.h, wall.x, y, wall.y, color); m.castShadow = false; body.add(m); return m; };
      if (wall.door) { const m = part(-4, 207, C.steel); if (wall.down) { m.scale.x = 0.5; } else m.scale.z = 0.5; part(203, ceiling - 203, C.wall); if (ceiling <= 204) body.children.pop(); }
      else part(-5, ceiling + 5, C.wall);
      const cap = kit.box(wall.w, 1.2, wall.h, wall.x, ceiling, wall.y, C.ink); cap.castShadow = false; cap.name = 'cap'; body.add(cap);
      g.add(body);
      return { wall, body, up: -1 };
    });
    const r = Math.hypot(home.w, home.h) / 2 + 40, cx = home.w / 2, cz = home.h / 2, sc = this.sun.shadow.camera;
    this.sun.target.position.set(cx, 0, cz); this.sun.position.set(cx - r * 0.55, r * 1.9, cz + r * 0.75);
    sc.left = sc.bottom = -r * 1.05; sc.right = sc.top = r * 1.05; sc.near = 10; sc.far = r * 4; sc.updateProjectionMatrix();
  }

  /** 비워 둘 자리, 겹친 곳, 고른 살림의 테두리 */
  private mark(s: Shown) {
    clear(this.marks);
    const flat = (r: Rect, h: number, color: string, opacity: number, top: boolean) => {
      const m = new Mesh(new BoxGeometry(r.w, h, r.h), new MeshBasicMaterial({ color, transparent: true, opacity, depthTest: !top, depthWrite: false }));
      m.position.set(r.x + r.w / 2, h / 2 + 0.3, r.y + r.h / 2); m.renderOrder = top ? 5 : 1; m.userData.own = true; this.marks.add(m);
    };
    const high = (r: Rect) => Math.max(20, ...s.placed.filter((p) => p.rect.x < r.x + r.w && r.x < p.rect.x + p.rect.w && p.rect.y < r.y + r.h && r.y < p.rect.y + p.rect.h).map((p) => this.top(p.id)).sort((a, b) => b - a).slice(1, 2));
    for (const p of s.placed) for (const z of s.zones[p.id] ?? []) flat(z, 0.2, '#ffffff', 0.32, false);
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
    const sel = s.placed.find((p) => p.id === s.selected);
    if (sel) {
      const h = this.top(sel.id), e = new LineSegments(new EdgesGeometry(new BoxGeometry(sel.rect.w + 2, h + 1, sel.rect.h + 2)), new LineBasicMaterial({ color: C.ink, depthTest: false }));
      e.position.set(sel.rect.x + sel.rect.w / 2, h / 2 + 0.5, sel.rect.y + sel.rect.h / 2); e.renderOrder = 6; e.userData.own = true; this.marks.add(e);
    }
  }
  private top(id: string) {
    const it = this.now!.items.find((i) => i.id === id), h = it?.h ?? 75;
    return it?.pin ? Math.min(h, this.now!.ceiling) : id === 'bed' ? Math.max(h, bedTop(h, this.now!.mattress) + 4) : h;
  }
  private lay(s: Shown) {
    clear(this.people);
    if (!s.lie) return;
    const o = new Group(), bed = s.placed.find((p) => p.id === 'bed'), it = s.items.find((i) => i.id === 'bed');
    if (s.lie.on === 'bed') {
      if (!bed || !it) return;
      const body = new Group(); body.add(...person(this.kit, s.lie.tall, true)); body.position.set(it.w / 2, bedTop(it.h ?? 35, s.mattress), 12 + ((it.h ?? 0) > 60 ? 4 : 0));
      o.add(body); turnTo(o, bed.rect, bed.turn); o.traverse((x) => { x.userData.id = 'bed'; });
    } else {
      const r = s.lie.on; o.add(...person(this.kit, s.lie.tall, false));
      if (r.w > r.h) { o.rotation.y = 90 * deg; o.position.set(r.x + 5, 0, r.y + r.h / 2); } else o.position.set(r.x + r.w / 2, 0, r.y + 5);
    }
    this.people.add(o);
  }

  // 보는 방향 ----------------------------------------------------------------
  /** 키 큰 살림이 뒤로 가는 방향 */
  private best({ home, placed }: Shown) {
    const cx = home.w / 2, cz = home.h / 2, r = Math.hypot(cx, cz);
    const cost = (a: number) => placed.reduce((sum, p) => sum + (Math.max(0, this.top(p.id) - 60) * Math.max(p.rect.w, p.rect.h) * ((p.rect.x + p.rect.w / 2 - cx) * Math.sin(a) + (p.rect.y + p.rect.h / 2 - cz) * Math.cos(a))) / r, 0);
    return [28, -28, 62, -62, 118, -118, 152, -152].map((d) => d * deg).reduce((a, b) => (cost(b) < cost(a) - 1 ? b : a));
  }
  private aim() {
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
    this.camera.position.copy(at).addScaledVector(back, far / this.zoom); this.camera.lookAt(at); this.camera.updateMatrixWorld();
  }
  private get look() { return this.goal ?? { az: this.az, tilt: this.tilt, zoom: this.zoom }; }
  spin(d: number) { const g = this.look; this.go({ az: Math.round((g.az + d * deg) / (15 * deg)) * 15 * deg, tilt: g.tilt, zoom: g.zoom }); }
  lift(d: number) { const g = this.look; this.go({ az: g.az, zoom: g.zoom, tilt: Math.min(78 * deg, Math.max(14 * deg, g.tilt + d * deg)) }); }
  scale(f: number, now = false) { const g = this.look, zoom = Math.min(3, Math.max(0.8, g.zoom * f)); if (now) { this.zoom = zoom; this.draw(); } else this.go({ az: g.az, tilt: g.tilt, zoom }); }
  private go(to: { az: number; tilt: number; zoom: number }) {
    this.touched = true;
    if (calm()) Object.assign(this, to); else this.goal = to;
    this.hooks.face(to.az); this.draw();
  }

  // 누르기와 끌기 -------------------------------------------------------------
  private aimRay(x: number, y: number) { const b = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new Vector2(((x - b.x) / b.width) * 2 - 1, 1 - ((y - b.y) / b.height) * 2), this.camera); }
  private hit(x: number, y: number): string | null {
    for (const [id, el] of this.hooks.tags()) { if (el.dataset.hid) continue; const b = el.getBoundingClientRect(); if (x >= b.left - 6 && x <= b.right + 6 && y >= b.top - 6 && y <= b.bottom + 6) return id; }
    this.aimRay(x, y);
    return this.ray.intersectObjects([this.things, this.people], true).find((h) => h.object.userData.id)?.object.userData.id ?? null;
  }
  private ground(x: number, y: number) { this.aimRay(x, y); return this.ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), 0), new Vector3()); }
  private down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    this.canvas.setPointerCapture(e.pointerId); this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size > 1) { this.hold = null; this.press = null; return; }
    this.press = { x: e.clientX, y: e.clientY, far: false }; this.goal = null;
    const id = this.hit(e.clientX, e.clientY), p = this.now?.placed.find((o) => o.id === id), at = this.ground(e.clientX, e.clientY);
    // 손가락으로는 한 번 눌러 고른 뒤에 끌 수 있다
    if (id && p && at && (e.pointerType === 'mouse' || this.now!.selected === id)) this.hold = { id, dx: p.rect.x - at.x, dz: p.rect.y - at.z };
  };
  private move = (e: PointerEvent) => {
    const was = this.pointers.get(e.pointerId);
    if (!was) { if (e.pointerType === 'mouse') this.canvas.style.cursor = this.hit(e.clientX, e.clientY) ? 'move' : 'grab'; return; }
    const next = { x: e.clientX, y: e.clientY };
    if (this.pointers.size === 2) {
      const other = [...this.pointers].find(([id]) => id !== e.pointerId)![1], gap = (p: { x: number; y: number }) => Math.hypot(p.x - other.x, p.y - other.y);
      this.pointers.set(e.pointerId, next); this.touched = true; this.scale(gap(next) / Math.max(gap(was), 1), true); return;
    }
    if (this.press && !this.press.far && Math.hypot(next.x - this.press.x, next.y - this.press.y) < 5) return;
    if (this.press && !this.press.far) { this.press.far = true; if (this.hold && this.now!.selected !== this.hold.id) this.hooks.select(this.hold.id); }
    this.pointers.set(e.pointerId, next);
    if (this.hold) { const at = this.ground(next.x, next.y); if (at) this.hooks.move(this.hold.id, at.x + this.hold.dx, at.z + this.hold.dz); return; }
    this.touched = true; this.canvas.style.cursor = e.pointerType === 'mouse' ? 'grabbing' : '';
    this.az -= ((next.x - was.x) / this.w) * 200 * deg; this.tilt = Math.min(78 * deg, Math.max(14 * deg, this.tilt + ((next.y - was.y) / this.h) * 110 * deg)); this.draw();
  };
  private up = (e: PointerEvent) => {
    if (this.press && !this.press.far && this.pointers.size === 1) this.hooks.select(this.hit(e.clientX, e.clientY));
    this.cancel(e); this.hooks.face(this.az);
  };
  private cancel = (e: PointerEvent) => { this.pointers.delete(e.pointerId); this.hold = null; this.press = null; this.canvas.style.cursor = ''; };

  // 그리기 --------------------------------------------------------------------
  draw = () => { if (!this.frame && this.now) this.frame = requestAnimationFrame(this.tick); };
  private tick = (t: number) => {
    this.frame = 0;
    if (!this.now) return;
    const dt = Math.min(50, t - this.last || 16), k = 1 - Math.exp(-dt / 70);
    this.last = t;
    let more = false;
    if (this.goal) {
      const g = this.goal; let near = true;
      for (const p of ['az', 'tilt', 'zoom'] as const) { this[p] += (g[p] - this[p]) * k; if (Math.abs(g[p] - this[p]) > 0.002) near = false; }
      if (near) { Object.assign(this, g); this.goal = null; } else more = true;
    }
    this.aim();
    const { x, z } = this.camera.position;
    for (const w of this.walls) {
      const { wall } = w, front = wall.down ? x > wall.x + wall.w / 2 : z > wall.y + wall.h / 2, high = front ? !wall.low : !wall.high, to = high ? 1 : 0;
      if (w.up < 0 || calm()) w.up = to; else if (w.up !== to) { w.up += (to - w.up) * k; if (Math.abs(to - w.up) < 0.01) w.up = to; else more = true; }
      const c = this.now.ceiling, tall = (LOW + 5 + (c - LOW) * w.up) / (c + 5);
      w.body.visible = !(wall.door && w.up < 0.02); w.body.scale.y = tall; w.body.position.y = -5 + 5 * tall;
      const cap = w.body.getObjectByName('cap')!; cap.scale.y = 1 / tall;
    }
    for (const [id, m] of this.made) for (const g of m.leaves) {
      const { i, side, len, slide } = g.userData.leaf, open = this.now.doors[id]?.[i], to = open ? (slide ? (side > 0 && g.parent!.children.some((o) => o.userData.leaf?.i === i + 1) ? 1 : 0) : open.angle / 90) : 0;
      if (calm()) g.userData.open = to; else if (g.userData.open !== to) { g.userData.open += (to - g.userData.open) * k * 0.6; if (Math.abs(to - g.userData.open) < 0.004) g.userData.open = to; else more = true; }
      if (slide) g.position.x = g.userData.home + g.userData.open * len * 0.94; else g.rotation.y = -side * g.userData.open * 90 * deg;
      const bad = !!open?.by && g.userData.open === to;
      if (bad !== !!g.userData.bad) { g.userData.bad = bad; g.traverse((o) => { if (o instanceof Mesh) { o.userData.was ??= o.material; o.material = bad ? this.kit.paint('#e8707c') : o.userData.was; } }); }
    }
    this.gl.render(this.scene, this.camera);
    this.names();
    if (more) this.draw();
  };
  /** 살림 위의 한 점이 화면 어디에 오는지 */
  private spots() {
    return this.now!.placed.map((p) => {
      const v = new Vector3(p.rect.x + p.rect.w / 2, this.top(p.id) + 3, p.rect.y + p.rect.h / 2);
      if (p.id === 'bed') { const s = 0.24, t = p.turn; v.x += t === 1 ? -p.rect.w * s : t === 3 ? p.rect.w * s : 0; v.z += t === 0 ? p.rect.h * s : t === 2 ? -p.rect.h * s : 0; v.y = bedTop(this.now!.items.find((i) => i.id === 'bed')?.h ?? 35, this.now!.mattress) + 4; }
      const far = v.distanceTo(this.camera.position); v.project(this.camera);
      return { id: p.id, x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h, far };
    });
  }
  /** 이름표를 붙인다. 겹치면 위로 올리고, 그래도 겹치면 뒤의 것을 숨긴다. */
  private names() {
    const tags = this.hooks.tags(), taken: { l: number; r: number; t: number; b: number }[] = [], sel = this.now!.selected;
    for (const s of this.spots().sort((a, b) => (b.id === sel ? 1 : 0) - (a.id === sel ? 1 : 0) || a.far - b.far)) {
      const el = tags.get(s.id);
      if (!el) continue;
      const w = el.offsetWidth / 2, h = el.offsetHeight, x = Math.min(Math.max(s.x, w + 2), this.w - w - 2);
      let at = { x, y: Math.max(s.y, h + 2) }, ok = false;
      for (const [i, j] of [[0, 0], [0, -0.7], [0, -1.2], [0.8, 0], [-0.8, 0], [0.8, -0.8], [-0.8, -0.8], [0, 1], [0.8, 0.9], [-0.8, 0.9]]) {
        const cx = Math.min(Math.max(x + i * w, w + 2), this.w - w - 2), cy = Math.min(Math.max(s.y + j * h, h + 2), this.h - 2), b = { l: cx - w, r: cx + w, t: cy - h, b: cy };
        if (taken.some((o) => b.l < o.r + 1 && o.l < b.r + 1 && b.t < o.b + 1 && o.t < b.b + 1)) continue;
        taken.push(b); at = { x: cx, y: cy }; ok = true; break;
      }
      el.style.transform = `translate(${at.x - w}px, ${at.y - h}px)`;
      if (ok) delete el.dataset.hid; else el.dataset.hid = '1';
    }
    this.canvas.dataset.ready = '1';
  }
  /** 저장할 그림. 흰 바탕에 지금 보는 방향 그대로 */
  shot(): Shot {
    const image = document.createElement('canvas'), tags = this.hooks.tags(), box = this.canvas.getBoundingClientRect();
    this.gl.setPixelRatio(Math.max(2, 1400 / this.w)); this.gl.setSize(this.w, this.h, false);
    const clearTo = this.gl.getClearColor(new Color()), alpha = this.gl.getClearAlpha();
    this.gl.setClearColor('#f1f3f6', 1); this.gl.render(this.scene, this.camera);
    image.width = this.canvas.width; image.height = this.canvas.height; image.getContext('2d')!.drawImage(this.canvas, 0, 0);
    this.gl.setClearColor(clearTo, alpha); this.size(this.w, this.h);
    return { image, width: this.w, height: this.h, labels: [...tags].filter(([, el]) => !el.dataset.hid).map(([id, el]) => { const b = el.getBoundingClientRect(); return { id, x: b.x - box.x + b.width / 2, y: b.y - box.y + b.height / 2 }; }) };
  }
  dispose() {
    cancelAnimationFrame(this.frame); this.now = null; this.off.abort(); this.kit.dispose(); this.roomKit.dispose(); clear(this.marks);
    this.gl.dispose(); this.gl.forceContextLoss();
  }
}
