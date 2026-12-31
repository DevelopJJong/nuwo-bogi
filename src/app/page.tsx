import { Fact } from '@/components/Fact.tsx';
import { Narrow } from '@/components/Narrow.tsx';
import { Planner } from '@/components/Planner.tsx';
import room from '@/images/room.webp';
import { planner, region } from '@/lib/data.ts';
import { FIRST, HOME, narrow } from '@/lib/pages.ts';
import { startOf } from '@/lib/start.ts';

export default function Home() {
  const first = region(HOME);
  return <main className="page"><Planner data={planner} first={first} start={startOf(planner, first, FIRST)} severe={narrow.list[0]} photo={room.src}><Narrow /><Fact /></Planner></main>;
}
