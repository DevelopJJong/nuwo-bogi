import type { PlannerData } from '@/lib/data.ts';
import { askPath, fitting, type Now } from '@/lib/living.ts';
import { Said } from './Said.tsx';
import { Week } from './When.tsx';

const MOST = 6;
/** 지금 놓은 방에 맞춰 이어서 볼 AI 추천. 방 종류, 못 놓은 살림, 세탁기나 베란다가 있는지에 따라 달라진다. */
export function Living({ data, now }: { data: PlannerData; now: Now }) {
  const list = fitting(now).flatMap((a) => { const r = data.living[a.slug]; return r ? [{ ...a, ...r }] : []; }).slice(0, MOST);
  return (
    <section className="block" aria-labelledby="living">
      <h2 id="living">이 방이라면 이어서 볼 것</h2>
      <p className="lead">지금 놓은 방에 맞춰 골랐어요. AI가 자주, 앞쪽에 말한 순서예요.</p>
      <ul className="rows living">
        {list.map((a) => (
          <li key={a.slug}>
            <p className="sub">{a.why}</p>
            <h3><a href={askPath(a.name)}>{a.name}</a></h3>
            <Said answers={a.answers} top={a.top} />
            <p className="sub"><a href={a.url} aria-label={`${a.name} GenRank에서 보기`}>GenRank <Week t={data.week} /></a></p>
          </li>
        ))}
      </ul>
      <p><a href="/ready">방 구하기부터 이사까지 AI 추천 {data.livingCount}가지 보기</a></p>
    </section>
  );
}
