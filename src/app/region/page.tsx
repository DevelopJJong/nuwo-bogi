import type { Metadata } from 'next';
import { Area } from '@/components/Area.tsx';
import { Crumbs } from '@/components/Crumbs.tsx';
import { Ld } from '@/components/Ld.tsx';
import { RankCite } from '@/components/RankCite.tsx';
import { SizeCompare } from '@/components/SizeCompare.tsx';
import { OpenHash } from '@/components/OpenHash.tsx';
import { FEW, pageSlugs, planner, rent, rules, week } from '@/lib/data.ts';
import { regionIndex, total } from '@/lib/pages.ts';
import { datasetLd } from '@/lib/ld.ts';
import { meta } from '@/lib/site.ts';
import { areaText, bothArea, josa, manwon, mean } from '@/lib/words.ts';
import { Months } from '@/components/When.tsx';

const { sidos, sidoBudget: b } = week.rent, money = `보증금 ${manwon(b.deposit)} 이하, 월세 ${b.monthly - 10}만 원 초과 ${manwon(b.monthly)} 이하`;
const known = sidos.filter((s) => s.count >= FEW && s.median != null).sort((x, y) => y.median! - x.median!), big = known[0], little = known.at(-1)!, average = mean(known.map((s) => s.median!));
const answer = `월세 ${manwon(b.monthly)}으로 구한 원룸의 가운데 크기는 ${josa(big.name, '이/가')} 전용 ${bothArea(big.median!)}으로 가장 넓고, ${josa(little.name, '이/가')} ${bothArea(little.median!)}으로 가장 좁아요.`;
export const metadata: Metadata = meta('/region', `지역별 원룸 크기, 같은 월세로 얼마나 넓을까요`, `월세 ${manwon(b.monthly)} 원룸의 가운데 크기는 ${big.name} ${areaText(big.median!, 'py')}, ${little.name} ${areaText(little.median!, 'py')}이에요. 시군구 ${pageSlugs.length}곳의 월세별 방 크기를 견줘 봐요.`, 'region');

export default function Regions() {
  return (
    <main className="page flat">
      <OpenHash />
      <Crumbs to={[{ name: '지역별로 보기', path: '/region' }]} />
      <div className="ask"><h1>같은 월세로 구하는 원룸, 지역마다 얼마나 다를까요?</h1><p className="answer">{answer}</p></div>
      <Ld data={datasetLd({ path: '/region', name: '지역별 원룸 크기와 AI 추천 살림을 다 놓기에 좁은 방', say: answer, place: '대한민국', measured: ['원룸 전용면적의 가운데 값', `AI 추천 살림 ${total}개를 다 놓기에 좁은 방의 비율`] })} />
      <div className="split">
        <div className="main">
          <section className="room" aria-labelledby="size">
            <h2 id="size">월세 {manwon(b.monthly)} 원룸은 {josa(big.name, '이/가')} 가장 넓고 {josa(little.name, '이/가')} 가장 좁아요</h2>
            <p className="lead">{money}로 맺은 원룸 계약의 가운데 크기를 같은 비율로 그렸어요.</p>
            <div className="scroll-x"><table className="rents">
              <thead><tr><th scope="col">지역</th><th scope="col" className="pic">크기 비교</th><th scope="col">가운데 크기</th><th scope="col">살림 {total}개에 좁은 방</th></tr></thead>
              <tbody>
                {known.map((s) => <tr key={s.name}><th scope="row"><a href={`#${regionIndex.find((r) => r.sido === s.name)?.id}`}>{s.name}</a></th><td className="pic"><SizeCompare name={s.name} area={s.median!} most={big.median!} average={average} /></td><td><b><Area v={s.median!} /></b></td>
                  <td>{s.count.toLocaleString('ko')}건 중 {Math.round((s.tooSmall / s.count) * 100)}%</td></tr>)}
              </tbody>
            </table></div>
            <p className="sub">평균은 위 {known.length}개 지역 크기의 평균 <Area v={average} j="예요" />. 전용면적 <Area v={rules.homes[1].to_m2!} /> 이하, <Months ym={rent.months} /> 새 계약이에요. 출처 <a href="https://rt.molit.go.kr/">국토교통부 실거래가</a>. {known.length < sidos.length && `계약이 ${FEW}건보다 적은 ${sidos.filter((s) => !known.includes(s)).map((s) => s.name).join(', ')}은 뺐어요. `}좁은 방은 AI가 1위로 꼽은 살림을 놓아 보고 셌어요. <RankCite />. <a href="/how#narrow">어떻게 셌는지 보기</a></p>
          </section>
        </div>
        <div className="side">
          <section className="block" aria-labelledby="list">
            <h2 id="list">시군구 {pageSlugs.length}곳</h2>
            <p>실거래가에서 찾은 시군구는 {planner.regions.length}곳이에요. 이 가운데 어느 월세든 원룸 계약이 {FEW}건 이상 있는 {pageSlugs.length}곳만 따로 페이지를 만들었어요. 나머지 {planner.regions.length - pageSlugs.length}곳은 첫 화면에서 골라 볼 수 있어요.</p>
            {regionIndex.map((s) => (
              <details key={s.id} id={s.id} className="fold" open={s === regionIndex[0]}><summary><h3>{s.sido}</h3><span className="sub">{s.list.length}곳</span></summary><ul className="links">{s.list.map((r) => <li key={r.slug}><a href={`/region/${r.slug}`} aria-label={`${s.sido} ${r.gu}${r.alias && !r.gu.startsWith(r.alias) ? ` (${r.alias})` : ''}`}>{r.gu}{r.alias && !r.gu.startsWith(r.alias) && ` (${r.alias})`}</a></li>)}</ul></details>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
