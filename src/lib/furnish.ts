// 순위표(data/weeks)와 크기표(data/sizes.json)를 이어 배치 계산에 넣을 살림을 만든다. 스크립트와 화면이 같이 쓴다.
import type { Item } from './layout.ts';

export const ITEMS = { bed: 'bed', fridge: 'fridge', washer: 'washer', tv: 'tv', wardrobe: 'furniture', desk: 'furniture', sofa: 'sofa' } as const;
export type ItemKey = keyof typeof ITEMS;
export const ITEM_KEYS = Object.keys(ITEMS) as ItemKey[];

export type Size = {
  item: ItemKey; id: string; name: string; w: number; d: number; h: number | null; open?: number;
  source: string; sourceBy: string; checked: string; variant?: string; drawnAs?: string; onTop?: boolean; note?: string;
};
export type Sizes = { products: Size[]; pending: { item: ItemKey; id: string; name: string; why: string }[] };
export type Ranked = { rank: number; id: string; slug: string; name: string; mentions: number; ai: number; score: number };
export type Question = { slug: string; text: string; url: string; weeks: number; asked: number; answers: number; top: Ranked[] };
export type Rule = { label: string; front: number | 'door' | 'open'; side?: number; h: number; why: string };
export type Rules = { items: Record<ItemKey, Rule> };
export type Candidate = { rank: number; id: string; slug: string; name: string; mentions: number; size: Size | null };

/** 품목별 후보를 순위대로. 크기를 모르면 size가 null */
export function candidates(item: ItemKey, week: { items: Record<string, Question> }, sizes: Sizes): Candidate[] {
  return week.items[ITEMS[item]].top.map((e) => ({
    rank: e.rank, id: e.id, slug: e.slug, name: e.name, mentions: e.mentions,
    size: sizes.products.find((p) => p.item === item && p.id === e.id) ?? null,
  }));
}

/** mm 크기를 배치 엔진이 쓰는 cm 살림으로. 소수점은 올려서 실제보다 작게 그리지 않는다. */
export function toItem(item: ItemKey, size: Size, rules: Rules): Item {
  const r = rules.items[item], cm = (n: number) => Math.ceil(n / 10);
  const front = r.front === 'door' ? cm(size.w) : r.front === 'open' ? cm((size.open ?? size.d) - size.d) : r.front;
  return { id: item, w: cm(size.w), d: cm(size.d), h: size.h ? cm(size.h) : r.h, front, ...(size.h ? {} : { rough: true }), ...(r.side ? { side: r.side } : {}) };
}

/** 품목마다 크기를 아는 것 가운데 가장 순위가 높은 것. 책상 위에 올리는 것은 바닥을 차지하지 않아 뺀다. */
export function firstSet(week: { items: Record<string, Question> }, sizes: Sizes, rules: Rules) {
  return ITEM_KEYS.flatMap((item) => {
    const c = candidates(item, week, sizes).find((x) => x.size && !x.size.onTop);
    return c?.size ? [{ ...c, size: c.size, item, place: toItem(item, c.size, rules) }] : [];
  });
}
