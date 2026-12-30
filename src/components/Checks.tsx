'use client';
import type { PlannerData } from '@/lib/data.ts';
import { makeStore } from '@/lib/store.ts';

const store = makeStore<string[]>('nuwo-bogi:checks', [], (v): v is string[] => Array.isArray(v));
const toggle = (id: string) => store.write(store.read().includes(id) ? store.read().filter((x) => x !== id) : [...store.read(), id]);

export function Checks({ data, on }: { data: PlannerData; on: string[] }) {
  const done = store.use();
  const show = data.checks.filter((c) => !c.needs.length || c.needs.some((x) => on.includes(x))).sort((a, b) => b.said - a.said);
  const group = (title: string, list: typeof show) => list.length > 0 && (
    <>
      <h3>{title}</h3>
      <ul className="checks">
        {list.map((c) => (
          <li key={c.id}>
            <label><input type="checkbox" checked={done.includes(c.id)} onChange={() => toggle(c.id)} /><span>{c.title}</span></label>
            <p className="sub">AI 답변 {c.answers}개 중 {c.said}개가 {c.about} 말했어요. <a href={c.url}>GenRank {data.week}</a></p>
          </li>
        ))}
      </ul>
    </>
  );
  return (
    <section className="block" aria-labelledby="check">
      <h2 id="check">결제하고 계약하기 전에 확인할 것</h2>
      <p className="lead">방에 놓은 살림에 맞춰 골랐어요. 체크한 것은 이 기기에만 저장해요.</p>
      {group('살림을 사기 전', show.filter((c) => c.needs.length))}
      {group('집을 계약하고 이사하기 전', show.filter((c) => !c.needs.length))}
    </section>
  );
}
