import type { Metadata } from 'next';
import { Area } from '@/components/Area.tsx';
import { Crumbs } from '@/components/Crumbs.tsx';
import { ItemChecks } from '@/components/ItemChecks.tsx';
import { Ld } from '@/components/Ld.tsx';
import { RankCite } from '@/components/RankCite.tsx';
import { RentFit } from '@/components/RentFit.tsx';
import { Still } from '@/components/Still.tsx';
import { planner, region, sizes, week } from '@/lib/data.ts';
import type { ItemKey } from '@/lib/furnish.ts';
import { nameUrl } from '@/lib/genrank.ts';
import { productLd } from '@/lib/ld.ts';
import { BRAND_ONLY, changeOf, fits, floorOf, groundOf, HOME, nameOf, planHref, productAnswer, productNote, productPath, products, productsOf, still, withProduct } from '@/lib/pages.ts';
import { meta } from '@/lib/site.ts';
import { homeFor } from '@/lib/start.ts';
import { bothArea, manwon, sizeText } from '@/lib/words.ts';
import { Day, Week } from '@/components/When.tsx';

type Props = { params: Promise<{ key: ItemKey; product: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => products.map((p) => ({ key: p.info.key, product: p.choice.slug }));
const find = async (params: Props['params']) => { const { key, product } = await params, slug = decodeURIComponent(product).normalize('NFC'); return products.find((p) => p.info.key === key && p.choice.slug === slug)!; };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find(params), { choice: c, info } = p, name = nameOf(p), size = `${name} 크기 ${sizeText(c.w, c.d)}`;
  const title = [`${size}, 원룸에 들어갈까요`, `${size}, 원룸 배치`, size, `${name} 크기`].find((t) => t.length <= 40) ?? `AI 추천 ${c.rank}위 ${info.label} 크기 ${sizeText(c.w, c.d)}`;
  return meta(productPath(p), title, productNote(p), `item-${info.key}-${c.id.slice(0, 8)}`);
}

export default async function ProductPage({ params }: Props) {
  const p = await find(params), { choice: c, info } = p, { key, question } = info, name = nameOf(p), pick = withProduct(p), first = info.first === p.index, ground = groundOf(p);
  const here = region(HOME), cond = homeFor(here, pick, planner)!, view = still(floorOf(cond.median!), pick), size = sizes.products.find((s) => s.item === key && s.id === c.id)!;
  const rows: [string, React.ReactNode][] = [
    ...(c.drawnAs ? [['크기를 잰 제품', c.drawnAs] as [string, string]] : []), ...(c.variant ? [['규격', c.variant] as [string, string]] : []),
    ['가로', `${c.w / 10}cm`], ['깊이', `${c.d / 10}cm`], ...(size.h ? [['높이', `${size.h / 10}cm`] as [string, string]] : []),
    ['앞에 비울 자리', c.place!.front ? `${c.place!.front}cm` : '없음'], ...(c.place!.side ? [['옆에 비울 자리', `한쪽 ${c.place!.side}cm`] as [string, string]] : []),
    ['크기 출처', <a key="s" href={size.source}>{size.sourceBy}, <Day d={size.checked} /> 확인</a>],
  ];
  return (
    <main className="page flat">
      <Crumbs to={[{ name: info.label, path: `/item/${key}` }, { name: c.name, path: productPath(p) }]} />
      <div className="ask"><h1 id="plan">{name}, {view.left.includes(key) ? '이 방에서는 자리를 못 찾았어요' : fits(view)}</h1><p className="answer">{productAnswer(p)}</p></div>
      <Ld data={productLd({ path: productPath(p), name, kind: info.label, say: productAnswer(p), w: c.w, d: c.d, h: size.h })} />
      <div className="split">
        <div className="main">
          <section className="room" aria-labelledby="plan">
            <div className="result">
              <p>{here.name}에서 보증금 {manwon(pick.deposit)}, 월세 {manwon(pick.monthly)}으로 구하는 가운데 크기 방이에요. 나머지 살림은 AI 추천 1위로 놓았어요.{key === 'washer' && ' 싱크대 아래 세탁기가 없는 방으로 봤어요.'} <RankCite /></p>
            </div>
            <Still name={`${here.name} 전용 ${bothArea(cond.median!)} 원룸`} view={view}>전용면적 <Area v={cond.median!} />, 살림 놓을 바닥 <Area v={view.m2} />. 실제 도면이 아니에요.</Still>
            <a className="dt-btn dt-btn--primary" href={planHref(HOME, pick)}>이 제품으로 내 방에 놓아 보기</a>
          </section>
          <section className="block" aria-labelledby="narrow">
            <h2 id="narrow">{first ? `이 제품을 놓으면 좁은 방이 ${p.tooSmall}건이에요` : `이 제품으로 바꾸면 ${changeOf(p)}`}</h2>
            <p>서울에서 보증금 {manwon(week.rent.budget.deposit)} 이하, 월세 {week.rent.budget.monthly - 10}만 원 초과 {manwon(week.rent.budget.monthly)} 이하로 맺은 계약 {week.rent.count.toLocaleString('ko')}건 가운데 전용면적이 <Area v={p.need} />보다 작은 방이에요. 가장 잘 놓이는 모양을 기준으로 셌으니, 이보다 넓어도 위 그림처럼 다 못 놓을 수 있어요. <RankCite />. <a href="/how#narrow">어떻게 셌는지 보기</a></p>
            {productsOf(key).length > 1 && <div className="scroll-x"><table className="rents goods">
              <caption>크기를 아는 {info.label} {productsOf(key).length}개 견주기, <a href={question.url}>GenRank <Week t={week.text} /></a></caption>
              <thead><tr><th scope="col">AI 추천 순위</th><th scope="col">가로 x 깊이</th><th scope="col">좁은 방</th></tr></thead>
              <tbody>{productsOf(key).map((x) => <tr key={x.choice.id}><th scope="row"><span>{x.choice.rank}위 {x === p ? <b>{x.choice.name}</b> : <a href={productPath(x)}>{x.choice.name}</a>}</span></th><td><b>{sizeText(x.choice.w, x.choice.d)}</b></td><td>{x.tooSmall}건</td></tr>)}</tbody>
            </table></div>}
          </section>
          <RentFit name={name} pick={pick} />
        </div>
        <div className="side">
          <section className="block" aria-labelledby="size">
            <h2 id="size">크기와 비워 둘 자리</h2>
            <table className="facts"><tbody>{rows.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td className="num">{v}</td></tr>)}</tbody></table>
            <p>바닥 <Area v={ground.use} j="를" /> 차지{c.place!.front ? <>하고, 앞에 비울 자리까지 더하면 <Area v={ground.all} j="예요" />.</> : '해요.'}</p>
            {BRAND_ONLY.includes(key) && <p className="sub">AI 추천은 브랜드까지예요. 같은 브랜드라도 제품마다 크기가 달라요.</p>}
          </section>
          <section className="block" aria-labelledby="rank">
            <h2 id="rank">AI 추천 {c.rank}위</h2>
            <p>“{question.text}”라고 물은 답변 {question.answers}개 중 {c.mentions}개에 나왔어요. <a href={question.url}>GenRank <Week t={week.text} /></a></p>
            <p className="sub"><a href={nameUrl(c.slug)}>GenRank에서 {c.name} 보기</a></p>
            <p className="sub"><a href={`/item/${key}`}>{info.label} 순위와 크기 모두 보기</a></p>
          </section>
          <ItemChecks item={key} />
        </div>
      </div>
    </main>
  );
}
