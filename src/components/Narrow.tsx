// 같은 돈이라도 AI 추천 살림을 다 놓기 힘든 동네. 숫자는 모두 data/rent.json에서 센 값이다.
import { planHref, narrow } from '@/lib/pages.ts';
import { items, rent, week } from '@/lib/data.ts';
import { manwon, months } from '@/lib/words.ts';

export function Narrow() {
  const { list, few } = narrow, top = list[0];
  if (!top) return null;
  return (
    <section className="block fact" aria-labelledby="narrow">
      <h2 id="narrow">{top.name} 월세 {manwon(top.monthly)} 방은 {top.count}건 중 {top.small}건이 AI 추천 살림을 다 놓기에 좁아요</h2>
      <p>서울에서 보증금 {manwon(rent.lows.deposit)} 이하 원룸을 동네와 월세로 나눠 세었어요. 좁은 방이 많은 순서예요.</p>
      <dl className="bars">
        {list.map((r) => <div key={r.slug}><dt><a href={planHref(r.slug, { deposit: rent.lows.deposit, monthly: r.monthly })}>{r.name} {manwon(r.monthly)}</a></dt><dd><span className="bar"><i style={{ width: `${(r.small / r.count) * 100}%` }} /></span><b className="num">{r.small}건</b> <span className="num sub">{r.count}건 중</span></dd></div>)}
      </dl>
      <p className="sub">가장 잘 놓이는 방 모양으로 세어서 적게 잡은 수예요. 동네마다 가장 심한 월세 하나씩이에요. {few}건보다 적은 곳은 뺐어요. {months(rent.months)} 새 계약, 출처 <a href="https://rt.molit.go.kr/">국토교통부 실거래가</a>, 살림 순위는 GenRank {week.text} {items.filter((i) => i.key !== 'washer').map((i, n) => <span key={i.key}>{n > 0 && ', '}<a href={i.question.url}>{i.label}</a></span>)} 질문이에요. <a href="/how#narrow">어떻게 셌는지 보기</a></p>
    </section>
  );
}
