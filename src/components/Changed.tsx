'use client';
import { useEffect } from 'react';
import { changed, picksOf } from '@/lib/changed.ts';
import type { PlannerData } from '@/lib/data.ts';
import type { ItemKey } from '@/lib/furnish.ts';
import { lastPicks } from '@/lib/saved.ts';
import { Week } from './When.tsx';

/** 새 주가 나온 뒤 다시 왔을 때, 지난번 살림의 순위가 어떻게 바뀌었는지 보여 준다. 닫을 때까지 남겨 둔다. */
export function Changed({ data, chosen, onPut }: { data: PlannerData; chosen: Record<ItemKey, number>; onPut: (c: Record<ItemKey, number>) => void }) {
  const last = lastPicks.use(), moved = changed(last, data);
  useEffect(() => { if (!changed(lastPicks.read(), data).length) lastPicks.write(picksOf(chosen, data)); }, [chosen, data]);
  if (!last || !moved.length) return null;
  const put = () => {
    const next = { ...chosen };
    for (const i of data.items) { const n = i.choices.findIndex((c) => c.id === last.picks[i.key]?.id && c.place); if (n >= 0) next[i.key] = n; }
    lastPicks.write(picksOf(next, data)); onPut(next);
  };
  return (
    <section className="block" aria-labelledby="changed">
      <h2 id="changed">지난번 살림 중 순위가 바뀐 것</h2>
      <p className="lead"><Week t={last.week} />에 보고 간 살림을 <Week t={data.week} /> 순위와 비교했어요.</p>
      <ul className="changed">
        {moved.map((m) => <li key={m.key}><p><b>{m.label}</b> {m.name}</p><p className="sub">{m.now ? `${m.before}위에서 ${m.now}위로 ${m.now < m.before ? '올랐어요' : '내려갔어요'}.` : `${m.before}위였는데 이번에는 5위 안에 없어요.`} <a href={m.url}>GenRank <Week t={data.week} /></a></p></li>)}
      </ul>
      <div className="keys">
        <button type="button" className="dt-btn dt-btn--weak" onClick={put}>지난번 살림으로 놓기</button>
        <button type="button" className="dt-btn dt-btn--ghost" onClick={() => lastPicks.write(picksOf(chosen, data))}>닫기</button>
      </div>
    </section>
  );
}
