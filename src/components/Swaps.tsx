import type { PlannerData } from '@/lib/data.ts';
import type { Pick } from '@/lib/start.ts';
import type { Swap } from '@/lib/swap.ts';
import { josa, list, sizeText } from '@/lib/words.ts';
import { Week } from './When.tsx';

const whole = (w: number, d: number) => sizeText(w, d).replaceAll(' ', '\u00a0'); // 치수가 두 줄로 갈라지지 않게

/** 방 밖에 남은 살림이 있을 때, 바꾸면 들어가는 다른 순위 제품 */
export function Swaps({ data, pick, swaps, label, onSwap }: { data: PlannerData; pick: Pick; swaps: Swap[] | null; label: (id: string) => string; onSwap: (s: Swap) => void }) {
  if (!swaps) return <p className="sub" role="status">바꾸면 들어가는 제품이 있는지 찾고 있어요.</p>;
  if (!swaps.length) return <p className="sub">5위 안에서는 바꿔서 들어가는 제품을 못 찾았어요.</p>;
  return (
    <ul className="swaps">
      {swaps.map((s, n) => {
        const parts = s.changes.map(({ key, to }) => { const info = data.items.find((i) => i.key === key)!; return { info, to: info.choices[to], now: info.choices[pick.chosen[key]] }; });
        const what = list(parts.map((p) => `${p.info.label} ${p.to.rank}위`)), self = s.gets.length === 1 && s.changes.length === 1 && s.changes[0].key === s.gets[0];
        return (
          <li key={s.changes.map((c) => c.key + c.to).join()}>
            <p><b>{parts.length === 1 ? `${josa(parts[0].info.label, '을/를')} ${parts[0].to.rank}위로` : `${what}로 함께`} 바꾸면 {self ? '' : `${list(s.gets.map(label))}까지 `}들어가요</b></p>
            {parts.map((p) => (
              <p key={p.info.key} className="sub">{p.to.name}{p.to.drawnAs && ` (${p.to.drawnAs} 크기)`}, {whole(p.now.w, p.now.d)}에서 {whole(p.to.w, p.to.d)}로 바뀌어요.{['fridge', 'washer'].includes(p.info.key) && ' 용량도 같이 봐 주세요.'} <a href={p.info.question.url}>GenRank <Week t={data.week} /></a></p>
            ))}
            <button type="button" className={n === 0 ? 'dt-btn dt-btn--primary' : 'dt-btn dt-btn--weak'} onClick={() => onSwap(s)}>{what}로 바꾸기</button>
          </li>
        );
      })}
    </ul>
  );
}
