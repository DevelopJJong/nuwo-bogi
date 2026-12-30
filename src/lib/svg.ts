// 바닥 그림 컴포넌트를 SVG 글자로 바꾼다. 공유 그림은 CSS 파일을 읽지 못해서 색을 그림 안에 넣는다.
import type { ReactElement, ReactNode } from 'react';

const NAME: Record<string, string> = { className: 'class', clipPath: 'clip-path' };
const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** 상태나 훅을 쓰지 않는 컴포넌트만 바꿀 수 있다. */
export function svgText(node: ReactNode): string {
  if (Array.isArray(node)) return node.map(svgText).join('');
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node !== 'object') return safe(String(node));
  const { type, props } = node as ReactElement<Record<string, unknown>>;
  if (typeof type === 'function') return svgText((type as (p: unknown) => ReactNode)(props));
  const { children, style, ...rest } = props;
  if (typeof type !== 'string') return svgText(children as ReactNode);
  const css = style ? ` style="${Object.entries(style).map(([k, v]) => `${k}:${v}`).join(';')}"` : '';
  const at = Object.entries(rest).filter(([k, v]) => v != null && !k.startsWith('aria-')).map(([k, v]) => ` ${NAME[k] ?? k}="${safe(String(v))}"`).join('');
  return `<${type}${type === 'svg' ? ' xmlns="http://www.w3.org/2000/svg"' : ''}${at}${css}>${svgText(children as ReactNode)}</${type}>`;
}

const ink = '#22272f', line = (w: number, o = 1) => `fill:none;stroke:${ink};stroke-width:${w};stroke-opacity:${o};stroke-linecap:round`, box = (fill: string, w = 1.6, o = 1) => `fill:${fill};stroke:${ink};stroke-width:${w};stroke-opacity:${o}`;
/** app.css의 밝은 화면 색과 같다. */
export const SVG_STYLE = Object.entries({
  floor: 'fill:#f3cf5b', seam: 'stroke:#dcb540;stroke-width:1;fill:none', solid: `fill:${ink}`, sill: 'fill:#cdd4db', tile: 'fill:#e9edf1', grout: 'fill:none;stroke:#cdd4db;stroke-width:1', block: box('#cdd4db'), door: line(1.2, 0.7),
  paper: box('#ffffff'), soft: box('#e3e7ec'), wood: box('#f0dfbf'), frame: `${box('#ffffff')};fill-opacity:.55`, sheet: box('#ffffff', 0.9, 0.55), shade: 'fill:#eef1f4', basin: box('#e3e7ec', 0.9, 0.55),
  line: line(1, 0.5), crease: line(1, 0.22), grip: line(1.8), tap: line(2.6), back: line(5), glass: box('#55606f', 1.2), glassline: 'fill:none;stroke:#55606f;stroke-width:3;stroke-linecap:round', screen: 'fill:none;stroke:#7fa9ea;stroke-width:1.6;stroke-linecap:round',
  ring: 'fill:none;stroke:#cdd4db;stroke-width:1.4', lamp: 'fill:#f3cf5b', ink: `fill:${ink}`, blanket: box('#7fa9ea', 1, 0.7), fold: box('#b4cdf5', 1, 0.7), stitch: line(0.9, 0.16),
  zone: `fill:#ffffff;fill-opacity:.26;stroke:${ink};stroke-width:1.2;stroke-dasharray:4 4;stroke-opacity:.5`, hatch: `stroke:${ink};stroke-width:2`,
  face: box('#f6d9c2', 1.2), eye: line(1.1), shirt: `${box('#ffffff', 1.2)};stroke-linejoin:round`, arm: 'fill:none;stroke:#f6d9c2;stroke-width:7;stroke-linecap:round', leg: line(12), quilt: `fill:${ink};fill-opacity:.16`,
}).map(([k, v]) => `.pl-${k}{${v}}`).join('');
