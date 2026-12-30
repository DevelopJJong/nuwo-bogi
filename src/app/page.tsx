import { Fact } from '@/components/Fact.tsx';
import { Planner } from '@/components/Planner.tsx';
import { planner, region } from '@/lib/data.ts';
import { HOME, HOME_AT } from '@/lib/pages.ts';
import { startOf } from '@/lib/start.ts';

export default function Home() {
  const first = region(HOME);
  return <main className="page"><Planner data={planner} first={first} start={startOf(planner, first, HOME_AT)}><Fact /></Planner></main>;
}
