import type { Metadata } from 'next';
import { Crumbs } from '@/components/Crumbs.tsx';
import { Ld } from '@/components/Ld.tsx';
import { RankCite } from '@/components/RankCite.tsx';
import { Week } from '@/components/When.tsx';
import { agree, answerOf, askNote, asks, backing, nearOf, sinceLast, WEEK } from '@/lib/asks.ts';
import { nameUrl } from '@/lib/genrank.ts';
import { askedLd, listLd } from '@/lib/ld.ts';
import { items } from '@/lib/data.ts';
import { itemAnswer, label, narrow, planHref, total } from '@/lib/pages.ts';
import { meta } from '@/lib/site.ts';
import { manwon } from '@/lib/words.ts';

type Props = { params: Promise<{ ask: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => asks.map((a) => ({ ask: a.path.split('/').at(-1)! }));
const find = async (params: Props['params']) => { const path = `/ready/${decodeURIComponent((await params).ask).normalize('NFC')}`; return asks.find((a) => a.path === path)!; };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await find(params);
  return meta(a.path, `${a.name} 추천, AI가 먼저 꼽은 이름`, askNote(a), `ready-${a.slug}`);
}

export default async function AskPage({ params }: Props) {
  const a = await find(params), near = nearOf(a), others = a.step.asks.filter((x) => x.slug !== a.slug), top = narrow.list[0];
  return (
    <main className="page flat">
      <Crumbs to={[{ name: '자취 준비', path: '/ready' }, { name: a.name, path: a.path }]} />
      <div className="ask"><h1>AI가 추천한 {a.name}</h1><p className="answer">{answerOf(a)} {backing(a)}</p></div>
      <Ld data={askedLd([{ q: a.text, a: `${answerOf(a)} ${backing(a)}` }])} />
      <Ld data={listLd(`AI가 추천한 ${a.name}`, a.more.map((t, i) => ({ name: t.name, rank: i + 1, path: null })))} />
      <div className="split read">
        <div className="main one-ask">
          <section className="block" aria-labelledby="ranks">
            <h2 id="ranks">{a.more.length > 1 ? `${a.more.length}위까지 순위` : '두 번 이상 나온 이름은 하나예요'}</h2>
            <p>“{a.text}”라고 물은 답변 {a.answers}개로 매겼어요. <a href={a.url}>GenRank <Week t={WEEK} /></a>{a.weeks < 2 && '. 한 주만 잰 결과예요'}</p>
            <table className="rents goods">
              <thead><tr><th scope="col">AI 추천 순위</th><th scope="col">나온 답변</th><th scope="col">말한 AI</th></tr></thead>
              <tbody>{a.more.map((t, i) => <tr key={t.slug}><th scope="row"><span>{i + 1}위 <a href={nameUrl(t.slug)}>{t.name}</a></span></th><td><b>{t.mentions}</b>/{a.answers}</td><td>{t.ai}개</td></tr>)}</tbody>
            </table>
            <p className="sub">답변에서 먼저 나올수록 순위가 높아요. 두 번 이상 나온 이름만 적었고, 누르면 GenRank의 그 이름 페이지로 가요. <a href="/how#rank">순위를 매긴 방법</a></p>
          </section>
          <section className="block" aria-labelledby="by">
            <h2 id="by">{agree(a)}</h2>
            <p><a href={a.url}>GenRank <Week t={a.seen} /></a>에 AI마다 앞쪽에 말한 이름이에요.</p>
            <table className="facts said"><tbody>{a.by.map((b) => <tr key={b.ai}><th scope="row">{b.ai}</th><td>{b.said.join(', ')}</td></tr>)}</tbody></table>
          </section>
          <section className="block" aria-labelledby="since">
            <h2 id="since">지난주와 견주면</h2>
            <p>{sinceLast(a)} <a href={a.url}>GenRank <Week t={WEEK} /></a></p>
          </section>
          <p>AI가 자주, 앞쪽에 말한 정도예요. 좋다는 보증은 아니니 값과 후기는 직접 확인하세요.</p>
        </div>
        <div className="side">
          <section className="block" aria-labelledby="try">
            <h2 id="try">{near.length ? '방에 놓을 살림도 보기' : '살림이 방에 들어갈까요?'}</h2>
            {near.length > 0 && <ul className="rows">{near.map((k) => <li key={k}><a href={`/item/${k}`}>{label(k)} 순위와 크기</a><p>{itemAnswer(k)} <a href={items.find((i) => i.key === k)!.question.url}>GenRank <Week t={WEEK} /></a></p></li>)}</ul>}
            {top && <p>{top.name} 월세 {manwon(top.monthly)} 방 {top.count}건 중 {top.small}건은 AI 추천 살림 {total}개를 다 놓기에 좁아요. <RankCite /></p>}
            {a.why && <p>첫 화면의 추천 칸에서는 이런 방일 때 이 질문을 먼저 보여 줘요. “{a.why}”</p>}
            <p><a className="dt-btn dt-btn--primary" href={top ? planHref(top.slug, { monthly: top.monthly }) : '/'}>내 방에 놓아 보기</a></p>
          </section>
          <section className="block" aria-labelledby="more">
            <h2 id="more">이어서 볼 질문</h2>
            <ul className="rows">{others.map((x) => <li key={x.slug}><a href={asks.find((y) => y.slug === x.slug)!.path}>{x.name}</a><p className="sub">AI 1위 {x.top[0].name}, <a href={x.url}>GenRank <Week t={WEEK} /></a></p></li>)}</ul>
            <p><a href="/ready">자취 질문 {asks.length}개 모두 보기</a></p>
          </section>
        </div>
      </div>
    </main>
  );
}
