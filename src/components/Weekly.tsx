// 지난주와 이번 주 순위를 견준 것. 두 주 모두 저장해 둔 GenRank 집계에서 센다.
import { moves, week } from '@/lib/data.ts';
import { josa, list } from '@/lib/words.ts';
import { Week } from './When.tsx';

export function Weekly() {
  if (!moves) return null;
  const some = moves.list.filter((m) => m.was || m.fresh.length), firsts = some.filter((m) => m.was);
  return (
    <section className="block" aria-labelledby="weekly">
      <h2 id="weekly">{firsts.length ? `이번 주에 ${josa(list(firsts.map((m) => m.label)), '은/는')} 1위가 바뀌었어요` : some.length ? '1위는 지난주와 같고, 5위 안에 새 이름이 들어왔어요' : '이번 주 순위는 지난주와 같아요'}</h2>
      <p className="lead"><Week t={moves.week} /> 순위와 <Week t={week.text} /> 순위를 견줬어요. 새 주가 나오면 다시 계산해요.</p>
      {some.length > 0 && <ul className="rows">
        {some.map((m) => <li key={m.key}>
          <p><b>{m.label}</b> {m.was && <>1위가 {m.was}에서 {josa(m.first, '으로/로')} 바뀌었어요. </>}{m.fresh.length > 0 && <>{josa(list(m.fresh), '이/가')} 5위 안에 새로 들어왔어요.</>}</p>
          <p className="sub"><a href={m.url}>GenRank <Week t={week.text} /></a></p>
        </li>)}
      </ul>}
    </section>
  );
}
