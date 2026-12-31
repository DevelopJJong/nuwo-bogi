import { Narrow } from '@/components/Narrow.tsx';
import { Fact } from '@/components/Fact.tsx';
import { Planner } from '@/components/Planner.tsx';
import { planner, region } from '@/lib/data.ts';
import { HOME, HOME_AT } from '@/lib/pages.ts';
import dongjak from '@/images/lie-seoul-dongjak.webp';
import seongbuk from '@/images/lie-seoul-seongbuk.webp';
import { startOf } from '@/lib/start.ts';

// 처음 보이는 방에서 침대에 누운 모습. 이 화면의 3D를 아래 주의 살림으로 찍었다. 주가 바뀌면 언제 그림인지 함께 적는다.
const TAKEN = '2026년 53주차';
const PHOTO: Record<string, string> = { 'seoul-dongjak': dongjak.src, 'seoul-seongbuk': seongbuk.src };

export default function Home() {
  const first = region(HOME);
  return <main className="page"><Planner data={planner} first={first} start={startOf(planner, first, HOME_AT)} photo={!PHOTO[HOME] ? undefined : { src: PHOTO[HOME], old: planner.week === TAKEN ? null : TAKEN }}><Narrow /><Fact /></Planner></main>;
}
