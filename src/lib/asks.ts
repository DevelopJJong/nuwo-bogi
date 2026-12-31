// 자취 질문마다 따로 여는 페이지에 쓰는 글. 이름과 숫자는 모두 저장된 결과(data/weeks)에서 온다.
import { items, living, week } from './data.ts';
import type { ItemKey } from './furnish.ts';
import { askPath, LIVING } from './living.ts';
import { isIt, josa, list } from './words.ts';

export const asks = living.flatMap((step) => step.asks.map((a) => ({ ...a, step, path: askPath(a.name), why: LIVING.flatMap((s) => s.asks).find((x) => x.slug === a.slug)?.now?.[1] ?? null })));
export type AskPage = (typeof asks)[number];

/** 질문에 바로 답하는 한 문장 */
export const answerOf = (a: { top: { name: string }[] }) => { const t = a.top.map((x) => x.name); return t.length > 1 ? `AI가 앞쪽에 꼽은 이름은 ${t.join(', ')} 순서예요.` : `AI가 가장 먼저 꼽은 이름은 ${isIt(t[0])}.`; };
/** 1위를 얼마나 많은 답변과 AI가 말했는지 */
export const backing = (a: AskPage) => { const t = a.more[0]; return `1위 ${josa(t.name, '은/는')} 답변 ${a.answers}개 중 ${t.mentions}개에 나왔고, AI ${t.ai}개가 말했어요.`; };
/** 검색 결과에 보이는 설명. 이름이 길면 뒤를 줄인다 */
export function askNote(a: AskPage) {
  const names = (n: number) => a.top.slice(0, n).map((t) => t.name).join(', '), tail = `AI ${a.by.length}개가 먼저 말한 이름을 견줬어요.`;
  const all = [3, 2, 1].flatMap((n) => [`${a.name}, AI가 앞쪽에 꼽은 이름은 ${josa(names(n), '이에요/예요')}. ${a.seen} 답변에서 ${tail}`, `${a.name}, AI가 앞쪽에 꼽은 이름은 ${josa(names(n), '이에요/예요')}. ${tail}`]);
  return all.find((t) => t.length <= 90) ?? all.at(-1)!;
}
/** AI마다 맨 먼저 말한 이름이 얼마나 겹치는지 */
export function agree(a: AskPage) {
  const count = new Map<string, number>(); for (const b of a.by) count.set(b.said[0], (count.get(b.said[0]) ?? 0) + 1);
  const [[name, n], next] = [...count].sort((x, y) => y[1] - x[1]);
  if (count.size === 1) return `AI ${a.by.length}개가 모두 ${josa(name, '을/를')} 맨 먼저 말했어요`;
  if (n === 1) return `AI ${a.by.length}개가 맨 먼저 말한 이름이 모두 달라요`;
  return next[1] === n ? `맨 먼저 말한 이름이 ${josa(list([name, next[0]]), '으로/로')} 갈렸어요` : `AI ${a.by.length}개 가운데 ${n}개가 ${josa(name, '을/를')} 맨 먼저 말했어요`;
}
/** 지난주에 매긴 순위와 견준 말. 지난주에 재지 않았으면 그렇게 말한다 */
export function sinceLast(a: AskPage) {
  if (!a.before.length) return '지난주에는 순위를 매길 답변이 없어서 견주지 못했어요.';
  const now = a.more[0].name, was = a.before[0], fresh = a.more.map((t) => t.name).filter((n) => !a.before.includes(n));
  return `${now === was ? `지난주에도 1위는 ${josa(now, '이었어요/였어요')}.` : `1위가 ${was}에서 ${josa(now, '으로/로')} 바뀌었어요.`} ${fresh.length ? `${josa(list(fresh), '이/가')} ${a.more.length}위 안에 새로 들어왔어요.` : `${a.more.length}위 안에 새로 들어온 이름은 없어요.`}`;
}

/** 이 질문과 이어지는 살림. 방에 놓아 보는 살림이 있을 때만 */
const NEAR: Record<string, ItemKey[]> = {
  'furniture-brands-small-apartments-ko': ['desk', 'wardrobe', 'sofa'], 'sofa-beds-for-guests': ['sofa', 'bed'], 'single-recliner-chairs': ['sofa'],
  'home-storage-best-shelving-hanger-2': ['wardrobe'], 'closet-organizer-brands-maximizing-space': ['wardrobe'], 'sturdy-chest-of-drawers': ['wardrobe'],
  'affordable-mattresses-ko': ['bed'], 'home-mattresses-best-topper': ['bed'], 'bedding-brands-offer-value-money-ko': ['bed'], 'home-bedding-best-pillow': ['bed'],
  'home-furniture-best-office-chair': ['desk'], 'height-adjustable-desks': ['desk'], 'home-lighting-best-desk-lamp': ['desk'],
  'living-room-tv-cabinets': ['tv'], 'electronics-projectors-best-general': ['tv'], 'home-laundry-best-general-5': ['washer'], 'home-laundry-best-general-2': ['washer'],
  'home-appliances-major-best-clothing-care': ['wardrobe'], 'home-storage-best-gap-storage': ['fridge'],
};
export const nearOf = (a: AskPage) => (NEAR[a.slug] ?? []).filter((k) => items.some((i) => i.key === k));
export const WEEK = week.text;
