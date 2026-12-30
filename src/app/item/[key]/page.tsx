import type { Metadata } from 'next';
import { Area } from '@/components/Area.tsx';
import { Crumbs } from '@/components/Crumbs.tsx';
import { Footprint } from '@/components/Drawing.tsx';
import { ItemChecks } from '@/components/ItemChecks.tsx';
import { items, rules, week } from '@/lib/data.ts';
import type { ItemKey } from '@/lib/furnish.ts';
import { BRAND_ONLY, HOME, itemStory, planHref, productPath, total, withProduct } from '@/lib/pages.ts';
import { meta } from '@/lib/site.ts';
import { josa, manwon, sizeText } from '@/lib/words.ts';

type Props = { params: Promise<{ key: ItemKey }> };
export const dynamicParams = false;
export const generateStaticParams = () => items.map(({ key }) => ({ key }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params, { text, all } = itemStory(key), info = items.find((i) => i.key === key)!;
  return meta(`/item/${key}`, `AI가 추천한 ${info.label} 순위와 크기, 내 방에 들어갈까요`, `“${info.question.text}”에 AI가 답한 1~${info.choices.length}위와 실제 크기예요. ${text}. 크기를 아는 ${all.length}개를 같은 비율로 그려 견줬어요.`, `item-${key}`);
}

export default async function ItemPage({ params }: Props) {
  const { key } = await params, info = items.find((i) => i.key === key)!, { all, best, first, text } = itemStory(key), { rent, fit } = week;
  const widest = Math.max(...all.map((p) => p.choice.place!.w)), rule = rules.items[key];
  return (
    <main className="page">
      <Crumbs to={[{ name: info.label, path: `/item/${key}` }]} />
      <div className="ask"><h1>AI가 추천한 {info.label}, 내 방에 들어갈까요?</h1></div>
      <div className="split">
        <div className="main">
          <section className="room" aria-labelledby="ranks">
            <div className="result">
              <h2 id="ranks">{text}</h2>
              <p>서울에서 보증금 {manwon(rent.budget.deposit)} 이하, 월세 {rent.budget.monthly - 10}만 원 초과 {manwon(rent.budget.monthly)} 이하 계약 {rent.count.toLocaleString('ko')}건에 AI 추천 살림 {total}개를 놓는다고 보고 셌어요.</p>
            </div>
            <ol className="ranks">
              {info.choices.map((c, i) => { const p = all.find((x) => x.index === i); return (
                <li key={c.id}>
                  <div className="foot-print">{p && <div style={{ width: `${(c.place!.w / widest) * 100}%` }}><Footprint it={c.place!} /></div>}</div>
                  <div>
                    <p><b>{c.rank}위 {p ? <a href={productPath(p)}>{c.name}</a> : c.name}</b></p>
                    <p className="sub">답변 {info.question.answers}개 중 {c.mentions}개, <a href={info.question.url}>GenRank {week.text}</a></p>
                    {p ? <p>{c.drawnAs && `${c.drawnAs} `}<span className="num">{sizeText(c.w, c.d)}</span>{c.variant && `, ${c.variant}`}<br />{c.id === first.choice.id ? '이 제품을 놓으면' : '이 제품으로 바꾸면'} 좁은 방 <b className="num">{p.tooSmall}건</b></p>
                      : <p>{c.onTop ? '책상 위에 올리는 제품이라 바닥을 차지하지 않아요' : '크기 확인 전이라 계산에서 뺐어요'}</p>}
                  </div>
                </li>); })}
            </ol>
            <a className="dt-btn dt-btn--primary" href={planHref(HOME, best.index === first.index ? {} : withProduct(best))}>{best.index === first.index ? '내 방에 놓아 보기' : `${best.choice.rank}위로 바꿔 내 방에 놓아 보기`}</a>
            <p className="sub">그림은 위에서 내려다본 모습이고 서로 같은 비율이에요. {rule.front ? '점선은 앞에 비워 둔 자리예요. ' : ''}{BRAND_ONLY.includes(key) && `AI 추천은 브랜드까지예요. 크기는 그 브랜드의 ${info.label} 하나로 그렸어요. `}좁은 방은 전용면적이 필요한 크기보다 작은 방이에요. <a href="/how#narrow">어떻게 셌는지 보기</a></p>
          </section>
        </div>
        <div className="side">
          <section className="block" aria-labelledby="rule">
            <h2 id="rule">{josa(info.label, '을/를')} 놓을 때 비워 두는 자리</h2>
            <p>{rule.why}.</p>
            <p className="sub">1위 {total}개를 다 놓은 가장 작은 바닥은 <Area v={fit.floor} j="였어요" />. 여기에 화장실, 주방, 현관 몫 <Area v={rules.bathKitchenEntry_m2} j="를" /> 더해 전용면적 <Area v={fit.need} j="가" /> 필요하다고 봤어요.</p>
          </section>
          <ItemChecks item={key} />
        </div>
      </div>
    </main>
  );
}
