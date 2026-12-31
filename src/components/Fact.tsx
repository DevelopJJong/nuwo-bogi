// 이 서비스가 직접 계산한 사실과 근거. 숫자는 모두 data/weeks에서 온다.
import { Area } from './Area.tsx';
import { RankCite } from './RankCite.tsx';
import { items, week, rules } from '@/lib/data.ts';
import { josa, manwon, months, sizeText } from '@/lib/words.ts';
import { Months, Week } from './When.tsx';

export function Fact() {
  const { fit, rent } = week, name = rules.items[fit.drop.item].label, n = fit.set.length;
  const pct = (v: number) => Math.round((v / rent.count) * 100);
  const rows = [{ text: `${n}개를 다 놓을 때`, v: fit.tooSmall }, { text: `${josa(name, '을/를')} 뺄 때`, v: fit.drop.tooSmall }];
  return (
    <section className="block fact" aria-labelledby="fact">
      <h2 id="fact">{name} 하나를 빼면 좁은 방이 {fit.tooSmall}건에서 {fit.drop.tooSmall}건으로 줄어요</h2>
      <p>서울에서 보증금 {manwon(rent.budget.deposit)} 이하, 월세 {rent.budget.monthly - 10}만 원 초과 {manwon(rent.budget.monthly)} 이하로 맺은 계약 {rent.count.toLocaleString('ko')}건을 살펴봤어요. AI가 1위로 꼽은 살림 {n}개를 놓기에 좁은 방이 몇 건인지 센 값이에요. 세탁기는 싱크대 아래에 있다고 보고 뺐어요.</p>
      <p className="sub"><RankCite /></p>
      <dl className="bars">
        {rows.map((r) => <div key={r.text}><dt>{r.text}</dt><dd><span className="bar"><i style={{ width: `${(r.v / rent.count) * 100}%` }} /></span><b className="num">{r.v}건</b> <span className="num sub">{pct(r.v)}%</span></dd></div>)}
      </dl>
      <details>
        <summary>어떻게 계산했나요</summary>
        <div className="why">
          <p>살림 {n}개를 겹치지 않게 놓고, 냉장고와 옷장 문이 열릴 자리와 폭 {rules.walk_cm}cm 통로를 남겼어요. 이렇게 놓아 본 가장 작은 바닥은 <Area v={fit.floor} j="였어요" />. 여러 순서로 놓아 본 결과라서, 더 좁은 방에 놓는 방법이 있을 수도 있어요. 방 모양이 길쭉하면 이보다 넓어도 다 못 놓을 수 있어요.</p>
          <p>여기에 화장실, 주방, 현관 몫 <Area v={rules.bathKitchenEntry_m2} j="를" /> 더한 전용면적 <Area v={fit.need} />보다 작으면 좁은 방으로 셌어요. <Area v={rules.bathKitchenEntry_m2} j="는" /> 어림한 값이에요. <Area v={fit.range[0].bathKitchenEntry} j="로" /> 보면 {fit.range[0].tooSmall}건에서 {fit.range[0].dropped}건, <Area v={fit.range[2].bathKitchenEntry} j="로" /> 보면 {fit.range[2].tooSmall}건에서 {fit.range[2].dropped}건이에요.</p>
          <p>계약은 <Months ym={rent.months} /> 연립다세대와 오피스텔의 새 월세 계약이에요. 재계약은 뺐어요. 출처는 <a href="https://rt.molit.go.kr/">국토교통부 실거래가</a>예요.</p>
          <p><a href="/how">기준값과 제품 크기 모두 보기</a></p>
          <h3>계산에 넣은 살림</h3>
          <ul>
            {fit.set.map((s) => { const q = items.find((i) => i.key === s.item)!.question; return (
              <li key={s.item}><b>{rules.items[s.item].label}</b> {s.drawnAs ?? s.name}, <a href={s.source}>{sizeText(s.w, s.d)}</a><br />
                <span className="sub">AI 추천 {s.rank}위 {s.name}, <a href={q.url}>GenRank <Week t={week.text} /></a></span></li>); })}
          </ul>
        </div>
      </details>
    </section>
  );
}
