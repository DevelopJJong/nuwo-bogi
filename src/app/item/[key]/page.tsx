import type { Metadata } from 'next';
import { Area } from '@/components/Area.tsx';
import { Crumbs } from '@/components/Crumbs.tsx';
import { Footprint } from '@/components/Drawing.tsx';
import { ItemChecks } from '@/components/ItemChecks.tsx';
import { Ld } from '@/components/Ld.tsx';
import { RankCite } from '@/components/RankCite.tsx';
import { RentFit } from '@/components/RentFit.tsx';
import { items, rules, week } from '@/lib/data.ts';
import type { ItemKey } from '@/lib/furnish.ts';
import { nameUrl } from '@/lib/genrank.ts';
import { listLd } from '@/lib/ld.ts';
import { BRAND_ONLY, changeOf, groundOf, HOME, itemAnswer, itemNote, itemStory, planHref, productPath, totalOf, withProduct } from '@/lib/pages.ts';
import { meta } from '@/lib/site.ts';
import { josa, manwon, sizeText } from '@/lib/words.ts';
import { Week } from '@/components/When.tsx';

type Props = { params: Promise<{ key: ItemKey }> };
export const dynamicParams = false;
export const generateStaticParams = () => items.map(({ key }) => ({ key }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params, info = items.find((i) => i.key === key)!;
  return meta(`/item/${key}`, `AI가 추천한 원룸 ${info.label} 순위와 크기`, itemNote(key), `item-${key}`);
}

export default async function ItemPage({ params }: Props) {
  const { key } = await params, info = items.find((i) => i.key === key)!, { all, best, first, text } = itemStory(key), { rent } = week;
  const widest = Math.max(...all.map((p) => p.choice.place!.w)), rule = rules.items[key], ground = groundOf(first);
  return (
    <main className="page flat">
      <Crumbs to={[{ name: info.label, path: `/item/${key}` }]} />
      <div className="ask"><h1>AI가 추천한 {info.label}, 내 방에 들어갈까요?</h1><p className="answer">{itemAnswer(key)}</p></div>
      <Ld data={listLd(`AI가 추천한 ${info.label} 순위`, info.choices.map((c, i) => { const p = all.find((x) => x.index === i); return { name: c.name, rank: c.rank, path: p ? productPath(p) : null }; }))} />
      <div className="split">
        <div className="main">
          <section className="room" aria-labelledby="ranks">
            <div className="result">
              <h2 id="ranks">{text}</h2>
              <p>서울에서 보증금 {manwon(rent.budget.deposit)} 이하, 월세 {rent.budget.monthly - 10}만 원 초과 {manwon(rent.budget.monthly)} 이하 계약 {rent.count.toLocaleString('ko')}건에 살림 {totalOf(key)}개를 놓을 때예요.{key === 'washer' && ' 싱크대 아래 세탁기가 없는 방으로 봤어요.'} <a href="/how#narrow">어떻게 셌는지 보기</a></p>
              <p className="sub">순위는 <a href={info.question.url}>GenRank <Week t={week.text} /></a>이고 답변에서 먼저 나올수록 높아요. AI 답변은 {info.question.answers}개 가운데 그 이름이 나온 수예요. 그림은 위에서 본 같은 비율이에요.{rule.front ? ' 점선은 비워 둘 자리예요.' : ''}</p>
            </div>
            <div className="scroll-x"><table className="rents goods">
              <thead><tr><th scope="col">AI 추천 순위</th><th scope="col">가로 x 깊이</th><th scope="col">좁은 방</th><th scope="col">AI 답변</th></tr></thead>
              <tbody>
                {info.choices.map((c, i) => { const p = all.find((x) => x.index === i); return (
                  <tr key={c.id}>
                    <th scope="row">
                      {p && <span className="foot-print" style={{ width: `${(c.place!.w / widest) * 100}%` }}><Footprint it={c.place!} say={`${c.rank}위 ${c.name}. 가로 ${c.w / 10}cm, 깊이 ${c.d / 10}cm${c.place!.front ? `, 앞에 ${c.place!.front}cm를 비움` : ''}`} /></span>}
                      <span>{c.rank}위 {p ? <a href={productPath(p)}>{c.name}</a> : c.name}</span>
                      {p && (c.drawnAs || c.variant) && <span className="sub">{[c.drawnAs, c.variant].filter(Boolean).join(', ')}</span>}
                      {!p && <span className="sub">{c.onTop ? '책상 위에 올리는 제품이라 바닥을 차지하지 않아요' : '크기 확인 전이라 계산에서 뺐어요'}</span>}
                    </th>
                    <td>{p ? <b>{sizeText(c.w, c.d)}</b> : '확인 전'}</td>
                    <td>{p ? `${p.tooSmall}건` : '안 셈'}</td>
                    <td><a href={info.question.url} aria-label={`AI 답변 ${info.question.answers}개 중 ${c.mentions}개, GenRank에서 보기`}>{c.mentions}/{info.question.answers}</a></td>
                  </tr>); })}
              </tbody>
            </table></div>
            <p className="sub">GenRank에서 이름별로 보기: {info.choices.map((c, i) => <span key={c.id}>{i > 0 && ', '}<a href={nameUrl(c.slug)}>{c.name}</a></span>)}</p>
            <a className="dt-btn dt-btn--primary" href={planHref(HOME, best.index === first.index && key !== 'washer' ? {} : withProduct(best))}>{best.index === first.index ? '내 방에 놓아 보기' : `${best.choice.rank}위로 바꿔 내 방에 놓아 보기`}</a>
            {BRAND_ONLY.includes(key) && <p className="sub">AI 추천은 브랜드까지예요. 크기는 그 브랜드의 {info.label} 하나로 그렸어요.</p>}
          </section>
          {all.length > 1 && <section className="block" aria-labelledby="change">
            <h2 id="change">다른 순위로 바꾸면</h2>
            <p>{first.choice.rank}위 {first.choice.name} 대신 놓았을 때 좁은 방이 몇 건 달라지는지 셌어요. {info.label} 순위는 <a href={info.question.url}>GenRank <Week t={week.text} /></a>예요.</p>
            <ul className="rows">{all.filter((p) => p !== first).map((p) => { const g = groundOf(p); return <li key={p.choice.id}><a href={productPath(p)}>{p.choice.rank}위 {p.choice.name}</a><p>{changeOf(p)}. 바닥은 <Area v={g.use} j="를" /> 차지{p.choice.place!.front ? <>하고, 앞에 비울 자리까지 <Area v={g.all} j="예요" />.</> : '해요.'}</p></li>; })}</ul>
            <p className="sub">나머지 살림은 AI 추천 1위로 두고 센 값이에요. <RankCite /></p>
          </section>}
          <RentFit name={`${first.choice.rank}위 ${first.choice.name}`} pick={withProduct(first)} />
        </div>
        <div className="side">
          <section className="block" aria-labelledby="rule">
            <h2 id="rule">{josa(info.label, '을/를')} 놓을 때 비워 두는 자리</h2>
            <p>{rule.why}.</p>
            <p>{first.choice.rank}위 {first.choice.name}{first.choice.place!.front ? <>에 앞자리를 더하면 바닥 <Area v={ground.all} j="를" /> 써요. 제품만은 <Area v={ground.use} j="예요" />.</> : <>의 바닥 자리는 <Area v={ground.use} j="예요" />.</>} <a className="sub" href={info.question.url}>GenRank <Week t={week.text} /></a></p>
          </section>
          <ItemChecks item={key} />
        </div>
      </div>
    </main>
  );
}
