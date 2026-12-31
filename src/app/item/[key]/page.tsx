import type { Metadata } from 'next';
import { Crumbs } from '@/components/Crumbs.tsx';
import { Footprint } from '@/components/Drawing.tsx';
import { ItemChecks } from '@/components/ItemChecks.tsx';
import { items, rules, week } from '@/lib/data.ts';
import type { ItemKey } from '@/lib/furnish.ts';
import { BRAND_ONLY, HOME, itemStory, planHref, productPath, totalOf, withProduct } from '@/lib/pages.ts';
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
  const { key } = await params, info = items.find((i) => i.key === key)!, { all, best, first, text } = itemStory(key), { rent } = week;
  const widest = Math.max(...all.map((p) => p.choice.place!.w)), rule = rules.items[key];
  return (
    <main className="page flat">
      <Crumbs to={[{ name: info.label, path: `/item/${key}` }]} />
      <div className="ask"><h1>AI가 추천한 {info.label}, 내 방에 들어갈까요?</h1></div>
      <div className="split">
        <div className="main">
          <section className="room" aria-labelledby="ranks">
            <div className="result">
              <h2 id="ranks">{text}</h2>
              <p>서울에서 보증금 {manwon(rent.budget.deposit)} 이하, 월세 {rent.budget.monthly - 10}만 원 초과 {manwon(rent.budget.monthly)} 이하 계약 {rent.count.toLocaleString('ko')}건에 살림 {totalOf(key)}개를 놓을 때예요.{key === 'washer' && ' 싱크대 아래 세탁기가 없는 방으로 봤어요.'} <a href="/how#narrow">어떻게 셌는지 보기</a></p>
              <p className="sub">순위는 <a href={info.question.url}>GenRank {week.text}</a>이고 답변에서 먼저 나올수록 높아요. 그림은 위에서 본 같은 비율이에요.{rule.front ? ' 점선은 비워 둘 자리예요.' : ''}</p>
            </div>
            <ol className="ranks">
              {info.choices.map((c, i) => { const p = all.find((x) => x.index === i); return (
                <li key={c.id}>
                  <div className="foot-print">{p && <div style={{ width: `${(c.place!.w / widest) * 100}%` }}><Footprint it={c.place!} /></div>}</div>
                  <div>
                    <p><b>{c.rank}위 {p ? <a href={productPath(p)}>{c.name}</a> : c.name}</b></p>
                    {p ? <p>{c.drawnAs && `${c.drawnAs} `}<span className="num">{sizeText(c.w, c.d)}</span>{c.variant && `, ${c.variant}`}</p>
                      : <p>{c.onTop ? '책상 위에 올리는 제품이라 바닥을 차지하지 않아요' : '크기 확인 전이라 계산에서 뺐어요'}</p>}
                    <p className="sub">{p && <>좁은 방 {p.tooSmall}건, </>}<a href={info.question.url}>AI 답변 {info.question.answers}개 중 {c.mentions}개</a></p>
                  </div>
                </li>); })}
            </ol>
            <a className="dt-btn dt-btn--primary" href={planHref(HOME, best.index === first.index && key !== 'washer' ? {} : withProduct(best))}>{best.index === first.index ? '내 방에 놓아 보기' : `${best.choice.rank}위로 바꿔 내 방에 놓아 보기`}</a>
            {BRAND_ONLY.includes(key) && <p className="sub">AI 추천은 브랜드까지예요. 크기는 그 브랜드의 {info.label} 하나로 그렸어요.</p>}
          </section>
        </div>
        <div className="side">
          <section className="block" aria-labelledby="rule">
            <h2 id="rule">{josa(info.label, '을/를')} 놓을 때 비워 두는 자리</h2>
            <p>{rule.why}.</p>
          </section>
          <ItemChecks item={key} />
        </div>
      </div>
    </main>
  );
}
