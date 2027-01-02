import type { Metadata } from 'next';
import { Crumbs } from '@/components/Crumbs.tsx';
import { Ld } from '@/components/Ld.tsx';
import { OpenHash } from '@/components/OpenHash.tsx';
import { living, planner, week } from '@/lib/data.ts';
import { answerOf } from '@/lib/asks.ts';
import { askPath } from '@/lib/living.ts';
import { askedLd } from '@/lib/ld.ts';
import { meta } from '@/lib/site.ts';
import { Said } from '@/components/Said.tsx';
import { TookCount, TookDone, TookList, TookRow } from '@/components/Took.tsx';
import { Week } from '@/components/When.tsx';

const count = living.reduce((n, s) => n + s.asks.length, 0);
export const metadata: Metadata = meta('/ready', `자취 준비, AI가 추천한 것 ${count}가지`, `원룸 이사 업체, 전월세 앱, 행거, 이불까지 자취를 시작할 때 묻는 ${count}가지에 AI가 먼저 꼽은 이름이에요. ${week.text} GenRank 결과예요.`, 'ready');

export default function Ready() {
  return (
    <main className="page flat">
      <OpenHash />
      <Crumbs to={[{ name: '자취 준비', path: '/ready' }]} />
      <div className="ask"><h1>자취를 시작할 때 AI는 무엇을 추천할까요?</h1></div>
      <Ld data={askedLd(living.flatMap((s) => s.asks.map((a) => ({ q: a.text, a: answerOf(a) }))))} />
      <div className="split read">
        <div className="main">
          <p className="lead ready-lead">방을 구하고, 이사하고, 살림을 채우는 차례로 모았어요. 최근 4주 동안 AI가 자주, 앞쪽에 말한 순서예요. 이름을 누르면 AI마다 먼저 말한 것을 볼 수 있어요.</p>
          <TookList slugs={planner.livingSlugs}>
            {living.map((s, i) => { const slugs = s.asks.map((a) => a.slug); return (
              <details key={s.id} id={s.id} className="fold stage-fold" open={i === 0}>
                <summary><h2>{s.name}</h2><TookCount slugs={slugs} /><span className="sub">{s.say}</span></summary>
                <TookDone slugs={slugs} />
                <ul className="rows living">
                  {s.asks.map((a) => (
                    <TookRow key={a.slug} slug={a.slug} name={a.name} head={<h3 id={a.slug}><a href={askPath(a.name)}>{a.name}</a></h3>}>
                      <p>{answerOf(a)}</p>
                      <Said answers={a.answers} top={a.top} />
                      <p className="sub">“{a.text}” <a href={a.url}>GenRank <Week t={week.text} /></a>{a.weeks < 2 && `. 한 주만 잰 결과예요`}</p>
                    </TookRow>
                  ))}
                </ul>
              </details>
            ); })}
          </TookList>
          <p>순위는 AI가 자주, 앞쪽에 말한 정도예요. 업체나 제품이 좋다는 보증은 아니에요. 두 번 이상 나온 이름이 없는 질문은 뺐어요. <a href="/how#rank">순위를 매긴 방법</a></p>
        </div>
        <div className="side">
          <section className="block" aria-labelledby="try">
            <h2 id="try">고른 가구가 방에 들어갈까요?</h2>
            <p>내 보증금과 월세로 구할 방에 침대, 냉장고, 소파를 실제 크기로 놓아 보세요.</p>
            <p><a className="dt-btn dt-btn--primary" href="/">내 방에 놓아 보기</a></p>
          </section>
        </div>
      </div>
    </main>
  );
}
