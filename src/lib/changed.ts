// 지난번에 고른 살림 가운데 이번 주에 순위가 바뀐 것
import type { PlannerData } from './data.ts';
import type { ItemKey } from './furnish.ts';
import type { Last } from './saved.ts';

export type Moved = { key: ItemKey; label: string; name: string; before: number; now: number | null; url: string };

export const picksOf = (chosen: Record<ItemKey, number>, data: PlannerData): Last => ({
  week: data.week,
  picks: Object.fromEntries(data.items.map((i) => { const { id, name, rank } = i.choices[chosen[i.key]]; return [i.key, { id, name, rank }]; })),
});
/** now가 null이면 5위 밖으로 나간 것 */
export function changed(last: Last | null, data: PlannerData): Moved[] {
  if (!last || last.week === data.week) return [];
  return data.items.flatMap((i) => {
    const p = last.picks[i.key];
    if (!p) return [];
    const now = i.choices.find((c) => c.id === p.id)?.rank ?? null;
    return now === p.rank ? [] : [{ key: i.key, label: i.label, name: p.name, before: p.rank, now, url: i.question.url }];
  });
}
