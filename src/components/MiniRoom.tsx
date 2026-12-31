// 표의 줄마다 붙이는 작은 방. 모양은 모두 같고 넓이만 달라서 눈으로 견준다. 같은 표 안에서는 비율이 같다.
const RATIO = 1.8, PAD = 12;
const size = (m2: number) => { const h = Math.sqrt(m2 / RATIO) * 100; return { w: h * RATIO, h }; };

export function MiniRoom({ area, most, say }: { area: number; most: number; say: string }) {
  const { w, h } = size(area);
  return <svg viewBox={`${-PAD} ${-PAD} ${size(most).w + PAD * 2} ${h + PAD * 2}`} role="img" aria-label={say} className="mini-room"><rect width={w} height={h} /></svg>;
}
