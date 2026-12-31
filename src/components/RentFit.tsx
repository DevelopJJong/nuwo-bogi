// 이 살림 한 벌을 월세마다 가운데 크기 방에 놓아 본 결과
import { region, rent } from '@/lib/data.ts';
import { DEPOSIT, fitByRent, fits, HOME, planHref } from '@/lib/pages.ts';
import type { Pick } from '@/lib/start.ts';
import { manwon } from '@/lib/words.ts';
import { Area } from './Area.tsx';
import { RankCite } from './RankCite.tsx';
import { Months } from './When.tsx';

export function RentFit({ pick, name }: { pick: Pick; name: string }) {
  const rows = fitByRent(pick), here = region(HOME).name;
  return (
    <section className="block" aria-labelledby="rent-fit">
      <h2 id="rent-fit">{here}에서 월세마다 놓아 보면</h2>
      <p>{name}에 나머지 AI 추천 1위 살림을 더해 놓았어요. 방은 보증금 {manwon(DEPOSIT)} 이하 원룸 계약의 가운데 크기예요.</p>
      <div className="scroll-x"><table className="rents">
        <thead><tr><th scope="col">월세</th><th scope="col">가운데 크기</th><th scope="col">놓아 본 결과</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.monthly}><th scope="row"><a href={planHref(HOME, { ...pick, monthly: r.monthly })}>{manwon(r.monthly)}</a></th><td><b><Area v={r.median} /></b></td><td>{fits(r.view)}</td></tr>)}</tbody>
      </table></div>
      <p className="sub">길쭉한 방에 놓은 결과예요. 방 모양이 다르면 달라질 수 있어요. <Months ym={rent.months} /> 새 계약, 출처 <a href="https://rt.molit.go.kr/">국토교통부 실거래가</a>, <RankCite /></p>
    </section>
  );
}
