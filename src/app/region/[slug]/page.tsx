import type { Metadata } from 'next';
import { Area } from '@/components/Area.tsx';
import { Crumbs } from '@/components/Crumbs.tsx';
import { Ld } from '@/components/Ld.tsx';
import { RankCite } from '@/components/RankCite.tsx';
import { SizeCompare } from '@/components/SizeCompare.tsx';
import { RegionPicks } from '@/components/RegionPicks.tsx';
import { SetList } from '@/components/SetList.tsx';
import { Still } from '@/components/Still.tsx';
import { pageSlugs, region, rent, rules, week } from '@/lib/data.ts';
import { DEPOSIT, FEW, fits, floorOf, label, nextOf, planHref, share, still, storyOf, total } from '@/lib/pages.ts';
import { nameUrl } from '@/lib/genrank.ts';
import { datasetLd } from '@/lib/ld.ts';
import { meta } from '@/lib/site.ts';
import { areaText, bothArea, josa, list, manwon, mean } from '@/lib/words.ts';
import { Months, Week } from '@/components/When.tsx';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => pageSlugs.map((slug) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params, { name } = region(slug);
  return meta(`/region/${slug}`, `${name} 원룸 크기와 AI 추천 살림 배치`, noteOf(slug), `region-${slug}`);
}
/** 검색 결과에 보이는 짧은 설명 */
function noteOf(slug: string) {
  const { main, tight } = storyOf(slug), r = tight ?? main!;
  return `${region(slug).name} 월세 ${manwon(main!.monthly)} 원룸은 가운데 크기가 전용 ${areaText(main!.median, 'py')}이에요. ${tight ? `월세 ${manwon(r.monthly)} 방 ${r.count.toLocaleString('ko')}건 중 ${r.small}건은 AI 추천 살림을 다 놓기에 좁아요.` : `계약 ${r.count.toLocaleString('ko')}건 모두 AI 추천 살림을 다 놓을 만했어요.`}`;
}
/** 이 페이지의 질문에 바로 답하는 두 문장 */
function answerOf(slug: string) {
  const { main, tight } = storyOf(slug), r = tight ?? main!, n = r.count.toLocaleString('ko');
  return `${region(slug).name}에서 월세 ${manwon(main!.monthly)}으로 계약된 원룸은 가운데 크기가 전용 ${bothArea(main!.median)}이에요. ${tight ? `월세 ${manwon(r.monthly)} 방 ${n}건 중 ${r.small}건은 AI 추천 살림 ${total}개를 다 놓기에 좁아요.` : `이 계약 ${n}건은 모두 AI 추천 살림 ${total}개를 다 놓을 만한 크기였어요.`}`;
}

export default async function RegionPage({ params }: Props) {
  const { slug } = await params, here = region(slug), { rows, main, tight, easy, contracts, town } = storyOf(slug), { name } = here;
  if (!main) return null; // 계약이 모자란 지역은 주소를 만들지 않아 여기로 오지 않는다
  const mid = still(floorOf(main.median)), low = main.low != null && main.low < main.median ? still(floorOf(main.low)) : null;
  const wide = Math.max(mid.home.w, low?.home.w ?? 0), short = (low?.left ?? []).filter((id) => !mid.left.includes(id)).map(label), pay = manwon(main.monthly), most = Math.max(...rows.map((r) => r.median)), average = mean(rows.filter((r) => r.count >= FEW).map((r) => r.median));
  const title = mid.left.length ? `월세 ${pay} 방에는 ${fits(mid)}` : short.length ? `월세 ${pay} 방은 작으면 ${josa(list(short), '이/가')} 남아요` : `월세 ${pay} 방에는 ${low ? '작은 편이어도 ' : ''}${fits(mid)}`;
  const { sido, near, alike } = nextOf(slug), answer = answerOf(slug);
  return (
    <main className="page flat">
      <Crumbs to={[{ name: '지역별로 보기', path: '/region' }, { name, path: `/region/${slug}` }]} />
      <div className="ask"><h1>{name}에서 구할 방에 AI 추천 살림이 다 들어갈까요?</h1><p className="answer">{answer}</p></div>
      <Ld data={datasetLd({ path: `/region/${slug}`, name: `${name} 월세별 원룸 크기와 AI 추천 살림을 다 놓기에 좁은 방`, say: answer, place: name, measured: ['원룸 전용면적의 가운데 값', `AI 추천 살림 ${total}개를 다 놓기에 좁은 방의 수`] })} />
      <div className="split">
        <div className="main">
          <section className="room" aria-labelledby="plan">
            <div className="result">
              <h2 id="plan">{title}</h2>
              <p>보증금 {manwon(DEPOSIT)} 이하로 가장 많이 맺은 원룸 월세라서 이 방에 놓아 봤어요.{tight && tight.monthly !== main.monthly && ` 계약 ${main.count.toLocaleString('ko')}건${main.small ? ` 중 ${main.small}건은 살림 ${total}개를 다 놓기에 좁은 방이었어요.` : ' 모두 살림을 다 놓을 만한 크기였어요.'}`}</p>
            </div>
            <Still name={`${name} 전용 ${bothArea(main.median)} 원룸`} view={mid} wide={wide}><b>가운데 크기 방.</b> 전용면적 <Area v={main.median} />, 살림 놓을 바닥 <Area v={mid.m2} />. {fits(mid)}.</Still>
            {low && <Still name={`${name} 전용 ${bothArea(main.low!)} 원룸`} view={low} wide={wide}><b>작은 편인 방.</b> 4건 중 1건은 전용면적이 <Area v={main.low!} /> 이하였어요. 살림 놓을 바닥 <Area v={low.m2} />. {fits(low)}.</Still>}
            <a className="dt-btn dt-btn--primary" href={planHref(slug, { monthly: main.monthly })}>이 방에 직접 놓아 보기</a>
            <p className="sub">넓이만 같은 길쭉한 방이에요. 실제 도면이 아니에요.</p>
          </section>
          <section className="block" aria-labelledby="rent">
            <h2 id="rent">{tight ? `${josa(name, '은/는')} 월세 ${manwon(tight.monthly)} 방이 가장 빠듯해요` : `${josa(name, '은/는')} 좁은 방이 거의 없었어요`}</h2>
            <p className="lead">{tight ? `${tight.count}건 중 ${tight.small}건(${share(tight)}%)이 살림 ${total}개를 다 놓기에 좁았어요.` : `보증금 ${manwon(DEPOSIT)} 이하 원룸 계약에서 센 값이에요.`}{easy && ` 월세 ${manwon(easy.monthly)}부터는 좁은 방이 10건 중 1건도 안 돼요.`}</p>
            <div className="scroll-x"><table className="rents">
              <thead><tr><th scope="col">월세</th><th scope="col" className="pic">크기 비교</th><th scope="col">가운데 크기</th><th scope="col">살림 {total}개에 좁은 방</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.monthly} className={r.count < FEW ? 'few' : undefined}>
                    <th scope="row"><a href={planHref(slug, { monthly: r.monthly })}>{manwon(r.monthly)}</a></th>
                    <td className="pic"><SizeCompare name={`${name} 월세 ${manwon(r.monthly)}`} area={r.median} most={most} average={average} /></td><td><b><Area v={r.median} /></b></td>
                    <td>{r.count < FEW ? `계약 ${r.count}건뿐` : `${r.count.toLocaleString('ko')}건 중 ${r.small}건`}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <p className="sub">월세를 누르면 그 방에 살림을 놓아 볼 수 있어요. 평균은 계약이 {FEW}건 이상인 월세 칸들의 평균 <Area v={average} j="예요" />. 전용면적 <Area v={rules.homes[1].to_m2!} /> 이하, <Months ym={rent.months} /> 새 계약 {contracts.toLocaleString('ko')}건이에요. 출처 <a href="https://rt.molit.go.kr/">국토교통부 실거래가</a>. 월세 {manwon(main.monthly)}은 {main.monthly - 10}만 원 초과 {manwon(main.monthly)} 이하 계약이에요. 좁은 방은 AI가 1위로 꼽은 살림을 놓아 보고 셌어요. <RankCite />. <a href="/how#narrow">어떻게 셌는지 보기</a></p>
          </section>
        </div>
        <div className="side">
          {town && <section className="block" aria-labelledby="town"><h2 id="town">AI도 자취하기 좋은 동네로 꼽았어요</h2><p>“{town.text}”라고 물은 답변에서 <a href={nameUrl(town.slug)}>{town.name}</a>{josa(town.name, '이/가').slice(town.name.length)} {town.rank}위였어요. <a href={town.url}>GenRank <Week t={week.text} /></a></p></section>}
          <SetList title={`놓아 본 살림 ${total}개`} />
          <section className="block" aria-labelledby="next">
            <h2 id="next">다른 지역도 보기</h2>
            {alike.length > 0 && <><h3>월세 {pay} 원룸 크기가 비슷한 곳</h3>
            <ul className="rows">{alike.map((a) => <li key={a.slug}><a href={`/region/${a.slug}`}>{a.name}</a><p className="sub">가운데 크기 전용 <Area v={a.median} />, 계약 {a.count.toLocaleString('ko')}건</p></li>)}</ul></>}
            {near.length > 0 && <details className="fold" open={near.length <= 12}><summary><h3>{sido}의 다른 지역</h3><span className="sub">{near.length}곳</span></summary><ul className="links">{near.map((r) => <li key={r.slug}><a href={`/region/${r.slug}`} aria-label={`${sido} ${r.gu} 원룸 크기`}>{r.gu}{r.alias && !r.gu.startsWith(r.alias) && ` (${r.alias})`}</a></li>)}</ul></details>}
          </section>
          <RegionPicks region={here} week={week.text} />
        </div>
      </div>
    </main>
  );
}
