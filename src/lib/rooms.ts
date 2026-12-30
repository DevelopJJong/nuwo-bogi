// 넓이(㎡)와 고른 모양으로 방을 그린다. 실제 도면이 아니라 같은 넓이의 네모다. 단위 cm.
import type { Room } from './layout.ts';

export const SHAPES = { box: '네모', long: '길쭉', ell: 'ㄱ자' } as const;
export type Shape = keyof typeof SHAPES;

export function roomOf(shape: Shape, m2: number): Room {
  const cm2 = m2 * 10000;
  if (shape === 'ell') {
    // 오른쪽 위가 가로 40%, 세로 35%만큼 잘린 모양
    const h = Math.round(Math.sqrt(cm2 / (1.25 * (1 - 0.4 * 0.35)))), w = Math.round(h * 1.25);
    return { w, h, notch: { w: Math.round(w * 0.4), h: Math.round(h * 0.35) } };
  }
  const h = Math.round(Math.sqrt(cm2 / (shape === 'box' ? 1.2 : 1.9)));
  return { w: Math.round(cm2 / h), h };
}
