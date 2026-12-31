// 3D에 쓰는 기본 모양. 모델링 프로그램에서 정한 치수를 가벼운 면으로 옮긴다. 단위 cm.
import { BoxGeometry, BufferAttribute, BufferGeometry } from 'three';

export type P2 = [number, number];
export type P3 = [number, number, number];
const make = (at: number[] | Float32Array, normal: number[] | Float32Array) => {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(Float32Array.from(at), 3)); g.setAttribute('normal', new BufferAttribute(Float32Array.from(normal), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array((at.length / 3) * 2), 2));
  return g;
};

/** 모서리를 둥글린 상자. 방향은 한 번만 구해 두고 크기만 바꿔 쓴다. 3D를 열 때 상자를 수백 개 만들어서 가벼워야 한다. */
const balls = new Map<number, Float32Array>();
export function rounded(w: number, h: number, d: number, r: number) {
  const n = r <= 0.6 ? 3 : r <= 2.5 ? 5 : 7; // 작은 모서리는 덜 잘게 나눈다
  if (!balls.has(n)) {
    const from = new BoxGeometry(1, 1, 1, n, n, n), g = from.toNonIndexed(), a = g.getAttribute('position').array as Float32Array, out = new Float32Array(a.length);
    for (let i = 0; i < a.length; i += 3) { const l = Math.hypot(a[i], a[i + 1], a[i + 2]); for (let k = 0; k < 3; k++) out[i + k] = a[i + k] / l; }
    balls.set(n, out); from.dispose(); g.dispose();
  }
  const way = balls.get(n)!, at = new Float32Array(way.length), half = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < way.length; i++) at[i] = Math.sign(way[i]) * half[i % 3] + way[i] * r;
  return make(at, way);
}

/** 가운데가 0인 둥근 네모 테두리. r은 모서리, n은 모서리를 나누는 수 */
export function frame(w: number, h: number, r: number, n = 4): P2[] {
  const k = Math.max(0.01, Math.min(r, w / 2 - 0.01, h / 2 - 0.01)), out: P2[] = [];
  for (const [i, x, y] of [[0, 1, 1], [1, -1, 1], [2, -1, -1], [3, 1, -1]]) for (let j = 0; j <= n; j++) { const a = ((i + j / n) * Math.PI) / 2; out.push([x * (w / 2 - k) + Math.cos(a) * k, y * (h / 2 - k) + Math.sin(a) * k]); }
  return out;
}
export const circle = (r: number, n = 24): P2[] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]);

/** 점의 수가 같은 테두리를 차례로 이어 붙인 겉면. 꺾인 곳은 각지게, 완만한 곳은 매끈하게 빛을 받는다. */
export function loft(rings: P3[][], caps: [start: boolean, end: boolean] = [true, true]) {
  const m = rings.length - 1, n = rings[0].length;
  // 겉과 안을 가린다. 양끝을 막은 덩어리의 부피가 음수면 도는 방향을 뒤집는다
  const six = (a: P3, b: P3, c: P3) => a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  let size = 0;
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    for (let i = 0; i < m; i++) size += six(rings[i][j], rings[i][k], rings[i + 1][k]) + six(rings[i][j], rings[i + 1][k], rings[i + 1][j]);
    if (j) size += six(rings[0][0], rings[0][k], rings[0][j]) + six(rings[m][0], rings[m][j], rings[m][k]);
  }
  const all = size < 0 ? rings.map((r) => [...r].reverse()) : rings, at = new Float32Array((m * 6 + (caps[0] ? 3 : 0) + (caps[1] ? 3 : 0)) * n * 3), nor = new Float32Array(at.length), face = new Float32Array(m * n * 3);
  let o = 0;
  // 네 점의 두 대각선에 수직인 방향
  const cross = (a: P3, b: P3, c: P3, d: P3, out: Float32Array | number[], p: number) => {
    const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.sqrt(x * x + y * y + z * z);
    out[p] = l ? x / l : 0; out[p + 1] = l ? y / l : 0; out[p + 2] = l ? z / l : 0; return l;
  };
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) cross(all[i][j], all[i][(j + 1) % n], all[i + 1][(j + 1) % n], all[i + 1][j], face, (i * n + j) * 3);
  const put = (i: number, j: number, di: number, dj: number, p: P3) => {
    const f = (i * n + j) * 3, fx = face[f], fy = face[f + 1], fz = face[f + 2], i2 = i + di, j2 = (j + dj + n) % n; let x = fx, y = fy, z = fz;
    for (let e = 1; e < 4; e++) { const r = e & 1 ? i2 : i; if (r < 0 || r >= m) continue; const g = (r * n + (e & 2 ? j2 : j)) * 3, gx = face[g], gy = face[g + 1], gz = face[g + 2]; if (gx * fx + gy * fy + gz * fz > 0.62) { x += gx; y += gy; z += gz; } }
    const l = Math.sqrt(x * x + y * y + z * z) || 1;
    at[o] = p[0]; at[o + 1] = p[1]; at[o + 2] = p[2]; nor[o] = x / l; nor[o + 1] = y / l; nor[o + 2] = z / l; o += 3;
  };
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    const k = (j + 1) % n, a = all[i][j], b = all[i][k], c = all[i + 1][k], d = all[i + 1][j];
    put(i, j, -1, -1, a); put(i, j, -1, 1, b); put(i, j, 1, 1, c); put(i, j, -1, -1, a); put(i, j, 1, 1, c); put(i, j, 1, -1, d);
  }
  const way = [0, 0, 0];
  for (const [on, r, flip] of [[caps[0], all[0], true], [caps[1], all[m], false]] as const) {
    if (!on) continue;
    const c = [0, 1, 2].map((k) => r.reduce((s, p) => s + p[k], 0) / n) as P3;
    for (let j = 0; j < n; j++) { const a = r[j], b = r[(j + 1) % n], p = flip ? b : a, q = flip ? a : b; cross(c, p, q, c, way, 0); for (const v of [c, p, q]) { at.set(v, o); nor.set(way, o); o += 3; } }
  }
  return make(at, nor);
}

/** 옆모습을 한 축으로 밀어낸 판. 양끝 모서리는 e만큼 둥글다. axis는 두께 방향 */
export function plate(axis: 'x' | 'y' | 'z', side: P2[], thick: number, e = 0) {
  const steps: P2[] = e > 0.05 ? [[0, e], [e * 0.3, e * 0.3], [e, 0], [thick - e, 0], [thick - e * 0.3, e * 0.3], [thick, e]] : [[0, 0], [thick, 0]];
  const w = Math.max(...side.map((p) => p[0])) - Math.min(...side.map((p) => p[0])), h = Math.max(...side.map((p) => p[1])) - Math.min(...side.map((p) => p[1]));
  return loft(steps.map(([t, k]) => side.map(([a, b]): P3 => { const u = a * (1 - (2 * k) / w), v = b * (1 - (2 * k) / h), s = t - thick / 2; return axis === 'x' ? [s, v, u] : axis === 'y' ? [u, s, v] : [u, v, s]; })));
}
/** 가운데 축(y)으로 돌린 모양. [반지름, 높이] */
export const spin = (side: P2[], n = 24) => loft(side.map(([r, y]) => circle(Math.max(r, 0.01), n).map(([x, z]): P3 => [x, y, z])), [side[0][0] > 0.02, side.at(-1)![0] > 0.02]);

/** 꺾이는 곳을 둥글린 대롱 */
export function tube(points: P3[], r: number, bend = 0, n = 10, top = r) {
  const line: P3[] = [], mix = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], len = (a: P3, b: P3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  points.forEach((p, i) => {
    if (!i || i === points.length - 1 || !bend) { line.push(p); return; }
    const a = points[i - 1], b = points[i + 1], from = mix(p, a, Math.min(0.49, bend / len(p, a))), to = mix(p, b, Math.min(0.49, bend / len(p, b)));
    for (let j = 0; j <= 4; j++) line.push(mix(mix(from, p, j / 4), mix(p, to, j / 4), j / 4));
  });
  const unit = (v: P3): P3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, x = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let side: P3 | null = null;
  return loft(line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dir = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const u: P3 = unit(x(dir, side ?? (Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))), v = x(u, dir), k = r + ((top - r) * i) / (line.length - 1); side = v;
    return circle(k, n).map(([c, s]): P3 => [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s]);
  }));
}

/** 천이나 솜처럼 부드러운 덩어리. puff는 가운데가 부푼 정도, crease는 주름의 깊이 */
export function soft(w: number, h: number, d: number, r: number, { step = 6, puff = 0, crease = 0, seed = 0, flatBottom = false }: { step?: number; puff?: number; crease?: number; seed?: number; flatBottom?: boolean } = {}) {
  const count = (v: number) => Math.max(5, Math.min(24, Math.round(v / step))), n = [count(w), count(h), count(d)], all = [w, h, d], k = Math.min(r, w / 2 - 0.1, h / 2 - 0.1, d / 2 - 0.1), half = all.map((v) => v / 2 - k);
  // 상자 겉면을 바둑판으로 나누고, 만나는 점은 하나로 친다
  const wide = n[0] + 1, deep = wide * (n[1] + 1), index = new Int32Array(deep * (n[2] + 1)).fill(-1), at: number[] = [], tri: number[] = [];
  const point = (i: number, j: number, l: number) => {
    const key = i + wide * j + deep * l;
    if (index[key] >= 0) return index[key];
    const p = [(i / n[0] - 0.5) * w, (j / n[1] - 0.5) * h, (l / n[2] - 0.5) * d], c = p.map((v, e) => Math.max(-half[e], Math.min(half[e], v))), ox = p[0] - c[0], oy = p[1] - c[1], oz = p[2] - c[2], len = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1, dx = ox / len, dy = oy / len, dz = oz / len;
    const x = c[0] + dx * k, y = c[1] + dy * k, z = c[2] + dz * k, up = flatBottom ? Math.max(0, dy) : Math.abs(dy), bell = Math.max(0, (1 - (2 * x / w) ** 2) * (1 - (2 * z / d) ** 2));
    const wave = crease && y > -h * 0.3 ? crease * (Math.sin(x * 0.085 + z * 0.05 + seed + Math.sin(z * 0.045 + seed * 2) * 2.2) * 0.6 + Math.sin(z * 0.13 - x * 0.06 + seed * 3 + Math.sin(x * 0.07) * 1.6) * 0.4) : 0, dent = Math.min(0, wave);
    at.push(x + dx * dent, y + dy * (puff * bell * up + wave * (up > 0.3 ? 1 : 0.5)), z + dz * dent);
    return (index[key] = at.length / 3 - 1);
  };
  for (const [a, b, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const end of [0, 1]) for (let i = 0; i < n[a]; i++) for (let j = 0; j < n[b]; j++) {
    const v = [0, 0, 0], q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([e, f]) => { v[a] = i + e; v[b] = j + f; v[c] = end * n[c]; return point(v[0], v[1], v[2]); });
    if (end) tri.push(q[0], q[1], q[2], q[0], q[2], q[3]); else tri.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  const sum = new Float32Array(at.length);
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3, ux = at[b] - at[a], uy = at[b + 1] - at[a + 1], uz = at[b + 2] - at[a + 2], vx = at[c] - at[a], vy = at[c + 1] - at[a + 1], vz = at[c + 2] - at[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const e of [a, b, c]) { sum[e] += x; sum[e + 1] += y; sum[e + 2] += z; }
  }
  const out = new Float32Array(tri.length * 3), nor = new Float32Array(out.length);
  tri.forEach((v, i) => { const e = v * 3, l = Math.sqrt(sum[e] ** 2 + sum[e + 1] ** 2 + sum[e + 2] ** 2) || 1; for (let f = 0; f < 3; f++) { out[i * 3 + f] = at[e + f]; nor[i * 3 + f] = sum[e + f] / l; } });
  return make(out, nor);
}

/** 가운데에 둥근 구멍이 난 판. 앞(+z)을 본다. cy는 판 가운데에서 구멍까지 */
export function holed(w: number, h: number, r: number, cy: number, n = 40) {
  const at: number[] = [], edge = (a: number): P2 => { const c = Math.cos(a), s = Math.sin(a), t = Math.min(c > 0 ? w / 2 / c : c < 0 ? -w / 2 / c : 1e9, s > 0 ? (h / 2 - cy) / s : s < 0 ? (-h / 2 - cy) / s : 1e9); return [c * t, s * t + cy]; };
  const turns = [...Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2), ...[[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => (Math.atan2((y * h) / 2 - cy, (x * w) / 2) + Math.PI * 2) % (Math.PI * 2))].sort((a, b) => a - b);
  turns.forEach((a, i) => { const b = turns[(i + 1) % turns.length], [ax, ay] = edge(a), [bx, by] = edge(b), p = [Math.cos(a) * r, Math.sin(a) * r + cy], q = [Math.cos(b) * r, Math.sin(b) * r + cy]; at.push(p[0], p[1], 0, ax, ay, 0, bx, by, 0, p[0], p[1], 0, bx, by, 0, q[0], q[1], 0); });
  return make(at, at.map((_, i) => (i % 3 === 2 ? 1 : 0)));
}
