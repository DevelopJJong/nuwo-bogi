import { week } from '@/lib/data.ts';
import type { ItemKey } from '@/lib/furnish.ts';
import { checksOf, label } from '@/lib/pages.ts';
import { Week } from './When.tsx';

/** AI 답변에서 센, 사기 전에 볼 것 */
export function ItemChecks({ item }: { item: ItemKey }) {
  const list = checksOf(item);
  if (!list.length) return null;
  return (
    <section className="block" aria-labelledby="check">
      <h2 id="check">{label(item)} 사기 전에 확인할 것</h2>
      <ul className="rows">
        {list.map((c) => <li key={c.id}><p>{c.title}</p><p className="sub">AI 답변 {c.answers}개 중 {c.said}개가 {c.about} 말했어요. <a href={c.url}>GenRank <Week t={week.text} /></a></p></li>)}
      </ul>
    </section>
  );
}
