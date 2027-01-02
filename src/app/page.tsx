import { Fact } from '@/components/Fact.tsx';
import { Ld } from '@/components/Ld.tsx';
import { Narrow } from '@/components/Narrow.tsx';
import { Planner } from '@/components/Planner.tsx';
import { RankCite } from '@/components/RankCite.tsx';
import { Weekly } from '@/components/Weekly.tsx';
import room from '@/images/room.webp';
import { moves, planner, region } from '@/lib/data.ts';
import { siteLd } from '@/lib/ld.ts';
import { FIRST, HOME, narrow } from '@/lib/pages.ts';
import { startOf } from '@/lib/start.ts';

/** 첫 화면에 적는 이번 주 변화. 1위가 바뀐 살림이 먼저다 */
const firsts = moves?.list.filter((m) => m.was) ?? [], came = moves?.list.reduce((n, m) => n + m.fresh.length, 0) ?? 0;
const fresh = !moves ? null : firsts.length === 1 ? `${firsts[0].label} 1위 바뀜` : firsts.length ? `1위 ${firsts.length}개 바뀜` : came ? `새 이름 ${came}개` : '지난주와 같아요';

export default function Home() {
  const first = region(HOME);
  return <main className="page"><Ld data={siteLd('AI가 추천한 살림을 방에 실제 크기로 놓아 보고 누워 보는 서비스. 첫 자취방을 구하는 사람이 살림을 결제하기 전에, 내 보증금으로 구할 방에 다 들어가는지 봐요')} /><Planner data={planner} first={first} start={startOf(planner, first, FIRST)} severe={narrow.list[0]} cite={<RankCite />} fresh={fresh} photo={room.src}><Weekly /><Narrow /><Fact /></Planner></main>;
}
