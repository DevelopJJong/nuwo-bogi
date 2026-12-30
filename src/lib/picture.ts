// 방 그림을 PNG 한 장으로 만든다. 다크 모드에서도 밝은 색으로 그린다.
import type { Shot } from '@/three/scene.ts';

type Label = { text: string[]; x: number; y: number };
type Card = { title: string; lines: string[]; labels: Label[]; foot: string[] };

const PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'opacity'];
const W = 1080, EDGE = 64, FONT = '"Pretendard Variable", Pretendard, sans-serif';

/** 스타일시트 없이도 같은 모습이 되도록 계산된 색과 선을 그림 안에 적는다. */
function standalone(svg: SVGSVGElement, w: number, h: number) {
  const box = document.createElement('div');
  box.dataset.theme = 'light';
  box.style.cssText = '--surface:#fff;position:fixed;left:-9999px;top:0;width:900px';
  const copy = svg.cloneNode(true) as SVGSVGElement;
  box.append(copy); document.body.append(box);
  for (const e of copy.querySelectorAll<SVGElement>('path,rect,circle,ellipse')) {
    const s = getComputedStyle(e);
    e.setAttribute('style', PROPS.map((p) => `${p}:${s.getPropertyValue(p)}`).join(';'));
  }
  box.remove();
  copy.removeAttribute('class'); copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', String(w)); copy.setAttribute('height', String(h));
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
}

/** 낱말 단위로 줄을 나눈다. */
function wrap(c: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = [];
  for (const word of text.split(' ')) {
    const next = out.length ? `${out.at(-1)} ${word}` : word;
    if (out.length && c.measureText(next).width <= max) out[out.length - 1] = next; else out.push(word);
  }
  return out;
}

/** from: 바닥 그림이거나, 3D로 보던 모습 */
export async function picture(from: SVGSVGElement | Shot, card: Card): Promise<Blob> {
  const { width, height } = 'image' in from ? from : from.viewBox.baseVal, scale = Math.min((W - EDGE * 2) / width, 1000 / height);
  const pw = width * scale, ph = height * scale;
  const all = [card.title, ...card.foot, ...card.lines, ...card.labels.flatMap((l) => l.text)].join('');
  await Promise.all([700, 600, 400].map((n) => document.fonts.load(`${n} 32px ${FONT}`, all))).catch(() => { /* 기본 글꼴로 그린다 */ });
  let img: CanvasImageSource;
  if ('image' in from) img = from.image;
  else { const i = img = new Image(); i.src = standalone(from, pw, ph); await i.decode(); }

  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!;
  const text: { font: string; color: string; size: number; gap: number; lines: string[] }[] = [
    { font: `700 52px ${FONT}`, color: '#22272f', size: 68, gap: 12, lines: [card.title] },
    { font: `400 32px ${FONT}`, color: '#4a515c', size: 46, gap: 4, lines: card.lines },
  ].map((t) => { c.font = t.font; return { ...t, lines: t.lines.flatMap((l) => wrap(c, l, W - EDGE * 2)) }; });
  const head = text.reduce((s, t) => s + t.lines.length * t.size + t.gap, 0);
  canvas.width = W; canvas.height = Math.round(EDGE + head + 28 + ph + 36 + card.foot.length * 38 + EDGE / 2);
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, canvas.height);
  c.textBaseline = 'middle';
  let y = EDGE;
  for (const t of text) { c.font = t.font; c.fillStyle = t.color; for (const l of t.lines) { c.fillText(l, EDGE, y + t.size / 2); y += t.size; } y += t.gap; }
  y += 28;
  const left = (W - pw) / 2;
  c.drawImage(img, left, y, pw, ph);
  c.font = `600 26px ${FONT}`; c.textAlign = 'center';
  for (const l of card.labels) {
    const x = left + l.x * scale, ly = y + l.y * scale, w = Math.max(...l.text.map((s) => c.measureText(s).width)) + 14, h = l.text.length * 32 + 4;
    c.fillStyle = 'rgba(255,255,255,.88)'; c.beginPath(); c.roundRect(x - w / 2, ly - h / 2, w, h, 7); c.fill();
    c.fillStyle = '#22272f'; l.text.forEach((s, i) => c.fillText(s, x, ly + 1 + (i - (l.text.length - 1) / 2) * 32));
  }
  c.textAlign = 'left'; c.font = `400 26px ${FONT}`; c.fillStyle = '#5d6470'; card.foot.forEach((l, i) => c.fillText(l, EDGE, y + ph + 48 + i * 38));
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('그림을 만들지 못했어요'))), 'image/png'));
}
