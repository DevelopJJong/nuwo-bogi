import type { RegionData } from '@/lib/data.ts';
import { Said } from './Said.tsx';
import { Week } from './When.tsx';

export function RegionPicks({ region, week, more }: { region: RegionData; week: string; more?: boolean }) {
  if (!region.picks.length) return more && region.page ? <section className="block"><p><a href={`/region/${region.slug}`}>{region.name} 월세별 방 크기 보기</a></p></section> : null;
  return (
    <section className="block" aria-labelledby="near">
      <h2 id="near">{region.wide ? `${region.wide} 전체` : region.name}에서 AI가 꼽은 곳</h2>
      <p className="lead">{region.wide && `${region.name}만 따로 잰 값은 아직 없어서 ${region.wide} 전체로 물은 답변을 보여 줘요. `}GenRank 점수가 높은 순서예요.</p>
      <div className="picks">
        {region.picks.map((p) => (
          <div key={p.key}>
            <h3>{p.label}{p.provisional && <span className="sub">임시 순위</span>}</h3>
            <Said answers={p.answers} top={p.top} />
            <a href={p.url}>GenRank <Week t={week} /></a>
          </div>
        ))}
      </div>
      {more && region.page && <p><a href={`/region/${region.slug}`}>{region.name} 월세별 방 크기 보기</a></p>}
    </section>
  );
}
