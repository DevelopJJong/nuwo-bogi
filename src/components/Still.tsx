// 옮길 수 없는 바닥 그림. 주소별 페이지에서 보여 준다.
import type { CSSProperties, ReactNode } from 'react';
import { tagsOf } from '@/lib/home.ts';
import { label, type Still as View } from '@/lib/pages.ts';
import { Drawing, PAD } from './Drawing.tsx';

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

/** wide: 나란히 견줄 때 가장 넓은 방의 가로. 같은 비율로 그린다 */
export function Still({ view, wide, tall = 170, children }: { view: View; wide?: number; tall?: number; children: ReactNode }) {
  const { home, placed, items, zones } = view, W = home.w + PAD * 2, H = home.h + PAD * 2;
  return (
    <figure className="still">
      <div className="stage" style={{ '--ratio': W / H } as CSSProperties}>
        <div className="plan" style={{ aspectRatio: `${W} / ${H}`, width: wide ? pct(W, wide + PAD * 2) : undefined }}>
          <Drawing home={home} placed={placed} items={items} zones={zones} bad={[]} blocked={[]} lie={{ tall, on: 'bed' }} />
          {tagsOf(home, placed).map((t) => <span key={t.id} className={`tag tag-${t.id}`} style={{ left: pct(t.x + PAD, W), top: pct(t.y + PAD, H) }}>{t.name}</span>)}
          {placed.map((p) => (
            <span key={p.id} className={`piece piece-${p.id}`} data-turn={p.turn} style={{ left: pct(p.rect.x + PAD, W), top: pct(p.rect.y + PAD, H), width: pct(p.rect.w, W), height: pct(p.rect.h, H) }}>
              <span>{label(p.id) === '세탁건조기' ? <>세탁<wbr />건조기</> : label(p.id)}</span>
            </span>
          ))}
        </div>
      </div>
      <figcaption>{children}</figcaption>
    </figure>
  );
}
