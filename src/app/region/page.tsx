import type { Metadata } from 'next';
import { Area } from '@/components/Area.tsx';
import { Crumbs } from '@/components/Crumbs.tsx';
import { SizeCompare } from '@/components/SizeCompare.tsx';
import { OpenHash } from '@/components/OpenHash.tsx';
import { FEW, pageSlugs, planner, rent, rules, week } from '@/lib/data.ts';
import { regionIndex, total } from '@/lib/pages.ts';
import { meta } from '@/lib/site.ts';
import { josa, manwon, mean, months } from '@/lib/words.ts';

const { sidos, sidoBudget: b } = week.rent, money = `보증금 ${manwon(b.deposit)} 이하, 월세 ${b.monthly - 10}만 원 초과 ${manwon(b.monthly)} 이하`;
const known = sidos.filter((s) => s.count >= FEW && s.median != null).sort((x, y) => y.median! - x.median!), big = known[0], little = known.at(-1)!, average = mean(known.map((s) => s.median!));
export const metadata: Metadata = meta('/region', `전국 ${pageSlugs.length}개 지역 원룸 크기, 같은 월세로 얼마나 넓을까요`, `월세 ${manwon(b.monthly)}으로 구하는 원룸의 가운데 크기는 ${big.name} ${big.median}㎡, ${little.name} ${little.median}㎡예요. 시군구마다 월세별 방 크기와 AI 추천 살림을 놓은 그림을 볼 수 있어요.`, 'region');

export default function Regions() {
  return (
    <main className="page flat">
      <OpenHash />
      <Crumbs to={[{ name: '지역별로 보기', path: '/region' }]} />
      <div className="ask"><h1>같은 월세로 구하는 원룸, 지역마다 얼마나 다를까요?</h1></div>
      <div className="split">
        <div className="main">
          <section className="room" aria-labelledby="size">
            <h2 id="size">월세 {manwon(b.monthly)} 원룸은 {josa(big.name, '이/가')} 가장 넓고 {josa(little.name, '이/가')} 가장 좁아요</h2>
            <p className="lead">{money}로 맺은 원룸 계약의 가운데 크기를 같은 비율로 그렸어요.</p>
            <div className="scroll-x"><table className="rents">
              <thead><tr><th scope="col">지역</th><th scope="col" className="pic">크기 비교</th><th scope="col">가운데 크기</th><th scope="col">살림 {total}개에 좁은 방</th></tr></thead>
              <tbody>
                {known.map((s) => <tr key={s.name}><th scope="row"><a href={`#${regionIndex.find((r) => r.sido === s.name)?.id}`}>{s.name}</a></th><td className="pic"><SizeCompare area={s.median!} most={big.median!} average={average} /></td><td><b><Area v={s.median!} /></b></td>
                  <td>{s.count.toLocaleString('ko')}건 중 {Math.round((s.tooSmall / s.count) * 100)}%</td></tr>)}
              </tbody>
            </table></div>
            <p className="sub">평균은 위 {known.length}개 지역 크기의 평균 <Area v={average} j="예요" />. 전용면적 <Area v={rules.homes[1].to_m2!} /> 이하, {months(rent.months)} 새 계약이에요. 출처 <a href="https://rt.molit.go.kr/">국토교통부 실거래가</a>. {known.length < sidos.length && `계약이 ${FEW}건보다 적은 ${sidos.filter((s) => !known.includes(s)).map((s) => s.name).join(', ')}은 뺐어요. `}<a href="/how#narrow">어떻게 셌는지 보기</a></p>
          </section>
        </div>
        <div className="side">
          <section className="block" aria-labelledby="list">
            <h2 id="list">시군구 {pageSlugs.length}곳</h2>
            {regionIndex.map((s) => (
              <details key={s.id} id={s.id} className="fold" open={s === regionIndex[0]}><summary><h3>{s.sido}</h3><span className="sub">{s.list.length}곳</span></summary><ul className="links">{s.list.map((r) => <li key={r.slug}><a href={`/region/${r.slug}`} aria-label={`${s.sido} ${r.gu}${r.alias && !r.gu.startsWith(r.alias) ? ` (${r.alias})` : ''}`}>{r.gu}{r.alias && !r.gu.startsWith(r.alias) && ` (${r.alias})`}</a></li>)}</ul></details>
            ))}
            <p className="sub">원룸 계약이 적은 {planner.regions.length - pageSlugs.length}곳은 첫 화면에서 고를 수 있어요.</p>
          </section>
        </div>
      </div>
    </main>
  );
}
