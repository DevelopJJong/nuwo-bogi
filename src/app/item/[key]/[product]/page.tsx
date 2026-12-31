import type { Metadata } from 'next';
import { Area } from '@/components/Area.tsx';
import { Crumbs } from '@/components/Crumbs.tsx';
import { ItemChecks } from '@/components/ItemChecks.tsx';
import { Still } from '@/components/Still.tsx';
import { planner, region, sizes, week } from '@/lib/data.ts';
import type { ItemKey } from '@/lib/furnish.ts';
import { BRAND_ONLY, fits, HOME, nameOf, planHref, productPath, products, floorOf, productsOf, still, totalOf, withProduct } from '@/lib/pages.ts';
import { meta } from '@/lib/site.ts';
import { homeFor } from '@/lib/start.ts';
import { josa, manwon, sizeText } from '@/lib/words.ts';

type Props = { params: Promise<{ key: ItemKey; product: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => products.map((p) => ({ key: p.info.key, product: p.choice.slug }));
const find = async (params: Props['params']) => { const { key, product } = await params, slug = decodeURIComponent(product).normalize('NFC'); return products.find((p) => p.info.key === key && p.choice.slug === slug)!; };
/** 1위 살림일 때와 견준 말 */
const change = (key: ItemKey, n: number) => { const now = productsOf(key)[0].tooSmall; return n < now ? `좁은 방이 ${now}건에서 ${n}건으로 줄어요` : n > now ? `좁은 방이 ${now}건에서 ${n}건으로 늘어요` : `좁은 방은 ${now}건으로 1위 살림과 같아요`; };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find(params), { choice: c, info } = p, name = nameOf(p);
  return meta(productPath(p), `${name} 크기 ${sizeText(c.w, c.d)}, 원룸에 들어갈까요`, `AI 추천 ${c.rank}위 ${info.label} ${name}의 가로와 깊이는 ${sizeText(c.w, c.d)}예요. AI 추천 살림 ${totalOf(info.key)}개와 함께 놓아 봤더니 ${info.first === p.index ? `다 놓기에 좁은 방이 서울 계약 ${week.rent.count.toLocaleString('ko')}건 중 ${p.tooSmall}건이에요` : change(info.key, p.tooSmall)}.`, `item-${info.key}-${c.id.slice(0, 8)}`);
}

export default async function ProductPage({ params }: Props) {
  const p = await find(params), { choice: c, info } = p, { key, question } = info, name = nameOf(p), pick = withProduct(p), first = info.first === p.index;
  const here = region(HOME), cond = homeFor(here, pick, planner)!, view = still(floorOf(cond.median!), pick), size = sizes.products.find((s) => s.item === key && s.id === c.id)!;
  const rows: [string, React.ReactNode][] = [
    ...(c.drawnAs ? [['크기를 잰 제품', c.drawnAs] as [string, string]] : []), ...(c.variant ? [['규격', c.variant] as [string, string]] : []),
    ['가로', `${c.w / 10}cm`], ['깊이', `${c.d / 10}cm`], ...(size.h ? [['높이', `${size.h / 10}cm`] as [string, string]] : []),
    ['앞에 비울 자리', c.place!.front ? `${c.place!.front}cm` : '없음'], ...(c.place!.side ? [['옆에 비울 자리', `한쪽 ${c.place!.side}cm`] as [string, string]] : []),
    ['크기 출처', <a key="s" href={size.source}>{size.sourceBy}, {size.checked.replaceAll('-', '. ')} 확인</a>],
  ];
  return (
    <main className="page flat">
      <Crumbs to={[{ name: info.label, path: `/item/${key}` }, { name: c.name, path: productPath(p) }]} />
      <div className="ask"><h1 id="plan">{name}, {view.left.includes(key) ? '이 방에서는 자리를 못 찾았어요' : fits(view)}</h1></div>
      <div className="split">
        <div className="main">
          <section className="room" aria-labelledby="plan">
            <div className="result">
              <p>{here.name}에서 보증금 {manwon(pick.deposit)}, 월세 {manwon(pick.monthly)}으로 구하는 가운데 크기 방이에요. 나머지 살림은 AI 추천 1위로 놓았어요.{key === 'washer' && ' 싱크대 아래 세탁기가 없는 방으로 봤어요.'}</p>
            </div>
            <Still view={view}>전용면적 <Area v={cond.median!} />, 살림 놓을 바닥 <Area v={view.m2} />. 실제 도면이 아니에요.</Still>
            <a className="dt-btn dt-btn--primary" href={planHref(HOME, pick)}>이 제품으로 내 방에 놓아 보기</a>
          </section>
          <section className="block" aria-labelledby="narrow">
            <h2 id="narrow">{first ? `이 제품을 놓으면 좁은 방이 ${p.tooSmall}건이에요` : `이 제품으로 바꾸면 ${change(key, p.tooSmall)}`}</h2>
            <p>서울에서 보증금 {manwon(week.rent.budget.deposit)} 이하, 월세 {week.rent.budget.monthly - 10}만 원 초과 {manwon(week.rent.budget.monthly)} 이하로 맺은 계약 {week.rent.count.toLocaleString('ko')}건 가운데 전용면적이 <Area v={p.need} />보다 작은 방이에요. 가장 잘 놓이는 모양을 기준으로 셌으니, 이보다 넓어도 위 그림처럼 다 못 놓을 수 있어요. <a href="/how#narrow">어떻게 셌는지 보기</a></p>
          </section>
        </div>
        <div className="side">
          <section className="block" aria-labelledby="size">
            <h2 id="size">크기와 비워 둘 자리</h2>
            <dl className="facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}</dl>
            {BRAND_ONLY.includes(key) && <p className="sub">AI 추천은 브랜드까지예요. 같은 브랜드라도 제품마다 크기가 달라요.</p>}
          </section>
          <section className="block" aria-labelledby="rank">
            <h2 id="rank">AI 추천 {c.rank}위</h2>
            <p>“{question.text}”라고 물은 답변 {question.answers}개 중 {c.mentions}개에 나왔어요. <a href={question.url}>GenRank {week.text}</a></p>
            <ul className="rows">
              {productsOf(key).filter((x) => x !== p).map((x) => <li key={x.choice.id}><a href={productPath(x)}>{x.choice.rank}위 {x.choice.name}</a><p className="sub num">{sizeText(x.choice.w, x.choice.d)}, 좁은 방 {x.tooSmall}건</p></li>)}
            </ul>
            <p className="sub"><a href={`/item/${key}`}>{info.label} 순위와 크기 모두 보기</a></p>
          </section>
          <ItemChecks item={key} />
        </div>
      </div>
    </main>
  );
}
