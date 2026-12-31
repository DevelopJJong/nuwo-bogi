// 3D에 입히는 무늬와 그늘. 그림 파일을 받지 않고 여기서 그린다. 단위 cm.
import { BufferAttribute, CanvasTexture, RepeatWrapping, SRGBColorSpace, type BufferGeometry, type Texture } from 'three';

export type Grain = 'wood' | 'floor' | 'paper' | 'tile' | 'cloth' | 'metro';
/** 무늬 한 장이 덮는 길이 */
const SPAN: Record<Grain, number> = { wood: 80, floor: 180, paper: 70, tile: 60, cloth: 9, metro: 30 };

/** 늘 같은 그림이 나오는 난수 */
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const sheet = (w: number, h: number, f: (c: CanvasRenderingContext2D) => void) => { const el = document.createElement('canvas'); el.width = w; el.height = h; f(el.getContext('2d')!); return el; };
const grey = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;

function grainSheet(kind: Grain) {
  const n = 512, r = dice(7);
  return sheet(n, n, (c) => {
    c.fillStyle = grey(244); c.fillRect(0, 0, n, n);
    /** 세로로 흐르는 나뭇결 */
    const vein = (x: number, w: number, top: number, len: number, count: number, dark: number) => {
      c.save(); c.beginPath(); c.rect(x, top, w, len); c.clip();
      for (let i = 0; i < count; i++) {
        const at = x + r() * w, sway = 3 + r() * 9, from = r() * 6;
        c.strokeStyle = `rgba(112,78,40,${0.04 + r() * dark})`; c.lineWidth = 0.6 + r() * 2.2; c.beginPath();
        for (let y = top; y <= top + len; y += 16) c.lineTo(at + Math.sin(((y - top) / len) * Math.PI * 2 + from) * sway * 0.5, y);
        c.stroke();
      }
      c.restore();
    };
    if (kind === 'wood') vein(0, n, 0, n, 130, 0.16);
    if (kind === 'floor') {
      const w = n / 12; // 폭 15cm 마루 무늬 장판
      for (let i = 0; i < 12; i++) {
        const cut = ((i * 197) % 512), v = 236 + r() * 19;
        for (const [top, len, tone] of [[0, cut, v], [cut, n - cut, 238 + r() * 16]] as const) { c.fillStyle = `rgb(${tone},${tone - 3},${tone - 9})`; c.fillRect(i * w, top, w, len); vein(i * w, w, top, len, 14, 0.12); }
        c.fillStyle = 'rgba(96,66,30,.38)'; c.fillRect(i * w, 0, 1.2, n); c.fillRect(i * w, cut, w, 1.2);
      }
    }
    if (kind === 'paper') for (let i = 0; i < 5200; i++) { c.fillStyle = grey(r() > 0.5 ? 255 : 222, 0.16); c.fillRect(r() * n, r() * n, 1 + r() * 5, 1 + r() * 1.6); }
    if (kind === 'tile') { c.fillStyle = grey(168); c.fillRect(0, 0, n, n); for (const x of [0, 1]) for (const y of [0, 1]) { c.fillStyle = grey(243 + r() * 10); c.fillRect(x * 256 + 3, y * 256 + 3, 250, 250); } }
    if (kind === 'metro') { c.fillStyle = grey(192); c.fillRect(0, 0, n, n); for (let y = 0; y < 4; y++) for (let x = -1; x < 2; x++) { c.fillStyle = grey(241 + r() * 12); c.fillRect(x * 256 + (y % 2) * 128 + 3, y * 128 + 3, 250, 122); } }
    if (kind === 'cloth') for (let y = 0; y < n; y += 16) for (let x = 0; x < n; x += 16) { const over = ((x + y) / 16) % 2; c.fillStyle = grey((over ? 247 : 222) + r() * 8); c.fillRect(x, y, 16, 16); c.fillStyle = grey(190, 0.5); if (over) c.fillRect(x, y + 14, 16, 2); else c.fillRect(x + 14, y, 2, 16); }
  });
}
export class Skin {
  private made = new Map<string, Texture>();
  private keep<T extends Texture>(key: string, f: () => T) { if (!this.made.has(key)) this.made.set(key, f()); return this.made.get(key) as T; }
  grain(kind: Grain) { return this.keep(kind, () => { const t = new CanvasTexture(grainSheet(kind)); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; }); }
  /** 살림 밑에 지는 그늘 */
  under() { return this.keep('under', () => new CanvasTexture(sheet(128, 128, (c) => { c.shadowColor = '#000'; c.shadowBlur = 20; c.shadowOffsetX = 200; c.fillStyle = '#000'; c.fillRect(-180, 20, 88, 88); }))); }
  /** 벽과 바닥이 만나는 구석의 그늘 */
  corner(w: number, h: number) {
    return this.keep(`corner ${Math.round(w)} ${Math.round(h)}`, () => new CanvasTexture(sheet(Math.ceil(w / 2), Math.ceil(h / 2), (c) => {
      const W = c.canvas.width, H = c.canvas.height, d = 24;
      for (const [x1, y1, x2, y2] of [[0, 0, d, 0], [W, 0, W - d, 0], [0, 0, 0, d], [0, H, 0, H - d]]) { const g = c.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, 'rgba(60,40,15,.34)'); g.addColorStop(0.35, 'rgba(60,40,15,.12)'); g.addColorStop(1, 'rgba(60,40,15,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    })));
  }
  /** 창살 그림자가 있는 햇빛 */
  light() {
    return this.keep('light', () => new CanvasTexture(sheet(256, 256, (c) => {
      c.filter = 'blur(5px)';
      c.fillStyle = '#fff'; c.fillRect(18, 14, 104, 228); c.fillRect(134, 14, 104, 228);
    })));
  }
  dispose() { this.made.forEach((t) => t.dispose()); this.made.clear(); }
}

/** 무늬가 실제 길이대로 나오게 면마다 좌표를 새로 매긴다. 나뭇결은 긴 쪽으로 흐른다. */
export function spread(g: BufferGeometry, kind: Grain, by: { x: number; z: number } = { x: 0, z: 0 }) {
  g.computeBoundingBox();
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = new Float32Array(p.count * 2), s = SPAN[kind], b = g.boundingBox!, size = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z];
  for (let i = 0; i < p.count; i++) {
    const a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], at = [p.getX(i) + by.x, p.getY(i), p.getZ(i) + by.z];
    let [u, v] = a[1] >= a[0] && a[1] >= a[2] ? [0, 2] : a[0] >= a[2] ? [2, 1] : [0, 1];
    if (kind === 'wood' && size[u] > size[v]) [u, v] = [v, u];
    uv[i * 2] = at[u] / s; uv[i * 2 + 1] = at[v] / s;
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2));
}
