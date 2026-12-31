import type { Metadata } from 'next';
import { Area } from '@/components/Area.tsx';
import { Crumbs } from '@/components/Crumbs.tsx';
import { SizeCompare } from '@/components/SizeCompare.tsx';
import { RegionPicks } from '@/components/RegionPicks.tsx';
import { SetList } from '@/components/SetList.tsx';
import { Still } from '@/components/Still.tsx';
import { pageSlugs, region, rent, rules, week } from '@/lib/data.ts';
import { DEPOSIT, FEW, fits, floorOf, label, planHref, share, still, storyOf, total } from '@/lib/pages.ts';
import { meta } from '@/lib/site.ts';
import { josa, list, manwon, mean, months } from '@/lib/words.ts';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => pageSlugs.map((slug) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params, { name } = region(slug), { tight, main, contracts } = storyOf(slug);
  const why = tight ? `월세 ${manwon(tight.monthly)} 방은 ${tight.count}건 중 ${tight.small}건이 AI 추천 살림 ${total}개를 다 놓기에 좁았어요.` : `월세 ${manwon(main!.monthly)} 방의 가운데 크기는 전용 ${main!.median}㎡예요.`;
  return meta(`/region/${slug}`, `${name} 원룸에 AI 추천 살림이 다 들어갈까요: 월세별 방 크기`, `${name}에서 보증금 ${manwon(DEPOSIT)} 이하로 맺은 원룸 월세 계약 ${contracts.toLocaleString('ko')}건을 봤어요. ${why} 실제 치수로 놓아 본 그림이 있어요.`, `region-${slug}`);
}

export default async function RegionPage({ params }: Props) {
  const { slug } = await params, here = region(slug), { rows, main, tight, easy, contracts, town } = storyOf(slug), { name } = here;
  if (!main) return null; // 계약이 모자란 지역은 주소를 만들지 않아 여기로 오지 않는다
  const mid = still(floorOf(main.median)), low = main.low != null && main.low < main.median ? still(floorOf(main.low)) : null;
  const wide = Math.max(mid.home.w, low?.home.w ?? 0), short = (low?.left ?? []).filter((id) => !mid.left.includes(id)).map(label), pay = manwon(main.monthly), most = Math.max(...rows.map((r) => r.median)), average = mean(rows.filter((r) => r.count >= FEW).map((r) => r.median));
  const title = mid.left.length ? `월세 ${pay} 방에는 ${fits(mid)}` : short.length ? `월세 ${pay} 방은 작으면 ${josa(list(short), '이/가')} 남아요` : `월세 ${pay} 방에는 ${low ? '작은 편이어도 ' : ''}${fits(mid)}`;
  return (
    <main className="page flat">
      <Crumbs to={[{ name: '지역별로 보기', path: '/region' }, { name, path: `/region/${slug}` }]} />
      <div className="ask"><h1>{name}에서 구할 방에 AI 추천 살림이 다 들어갈까요?</h1></div>
      <div className="split">
        <div className="main">
          <section className="room" aria-labelledby="plan">
            <div className="result">
              <h2 id="plan">{title}</h2>
              <p>보증금 {manwon(DEPOSIT)} 이하로 가장 많이 맺은 원룸 월세예요. 계약 {main.count.toLocaleString('ko')}건{main.small ? ` 중 ${main.small}건은 살림 ${total}개를 다 놓기에 좁은 방이었어요.` : ' 모두 살림을 다 놓을 만한 크기였어요.'}</p>
            </div>
            <Still view={mid} wide={wide}><b>가운데 크기 방.</b> 전용면적 <Area v={main.median} />, 살림 놓을 바닥 <Area v={mid.m2} />. {fits(mid)}.</Still>
            {low && <Still view={low} wide={wide}><b>작은 편인 방.</b> 4건 중 1건은 전용면적이 <Area v={main.low!} /> 이하였어요. 살림 놓을 바닥 <Area v={low.m2} />. {fits(low)}.</Still>}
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
                    <td className="pic"><SizeCompare area={r.median} most={most} average={average} /></td><td><b><Area v={r.median} /></b></td>
                    <td>{r.count < FEW ? `계약 ${r.count}건뿐` : `${r.count.toLocaleString('ko')}건 중 ${r.small}건`}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <p className="sub">월세를 누르면 그 방에 살림을 놓아 볼 수 있어요. 평균은 계약이 {FEW}건 이상인 월세 칸들의 평균 <Area v={average} j="예요" />. 전용면적 <Area v={rules.homes[1].to_m2!} /> 이하, {months(rent.months)} 새 계약 {contracts.toLocaleString('ko')}건이에요. 출처 <a href="https://rt.molit.go.kr/">국토교통부 실거래가</a>. <a href="/how#narrow">어떻게 셌는지 보기</a></p>
          </section>
        </div>
        <div className="side">
          {town && <section className="block" aria-labelledby="town"><h2 id="town">AI도 자취하기 좋은 동네로 꼽았어요</h2><p>“{town.text}”라고 물은 답변에서 {josa(town.name, '이/가')} {town.rank}위였어요. <a href={town.url}>GenRank {week.text}</a></p></section>}
          <SetList title={`놓아 본 살림 ${total}개`} />
          <RegionPicks region={here} week={week.text} />
        </div>
      </div>
    </main>
  );
}
