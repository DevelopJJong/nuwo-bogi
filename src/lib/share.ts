// 고른 조건, 제품, 직접 잰 크기, 옮긴 자리를 주소 뒤(#)에 담는다. # 뒤는 서버로 가지 않는다.
import type { PlannerData } from './data.ts';
import type { ItemKey } from './furnish.ts';
import { KINDS, type Dim, type Kind } from './home.ts';
import { body, type Item, type Placed } from './layout.ts';
import { SHAPES, type Shape } from './rooms.ts';
import { builtIn, haveAsIs, haveIn, itemsFor, withHave, type Fix, type FixKind, type Mine, type More, type Pick } from './start.ts';

/** 직접 넣는 크기(cm)의 범위 */
export const OWN = { min: 150, max: 1200 }, BATH = { min: 80, max: 400 }, SINK = { min: 0, max: 400 }, THING = { min: 10, max: 400 }, CEILING = { min: 150, max: 400 }, BALCONY = { min: 80, max: 300 }, FRONT = { min: 0, max: 200 };
export const MAX_MORE = 8, MAX_FIXED = 6, NAME = 10;
const within = (n: number, r: { min: number; max: number }) => Number.isInteger(n) && n >= r.min && n <= r.max;
export const okOwn = (n: number) => within(n, OWN);
const okDim = (d: Dim, r = OWN) => within(d.w, r) && within(d.h, r);
export const okMine = (m: Mine) => within(m.w, THING) && within(m.d, THING) && within(m.front, FRONT) && (m.h === undefined || within(m.h, THING));
/** 숫자 칸에서 크기를 읽는다. 높이가 없는 예전 주소도 받는다. */
const sizeOf = ([w, d, front, h]: number[]): Mine => ({ w, d, front, ...(h === undefined ? {} : { h }) });
/** 주소의 구분 글자와 겹치지 않는 이름 */
export const cleanName = (s: string) => s.replace(/[._\s]+/g, ' ').trim().slice(0, NAME);

/** at: 손으로 옮긴 자리. 자동으로 놓은 자리면 null. gone: 이번 주 순위에 없어서 1위로 바꾼 품목 */
export type Shared = { slug: string; pick: Pick; at: Placed[] | null; gone: ItemKey[] };

const short = (id: string) => id.slice(0, 8);
const dim = (d: Dim) => `${d.w}x${d.h}`;

export function encode({ slug, pick, at }: Omit<Shared, 'gone'>, data: PlannerData): string {
  const q = new URLSearchParams({ r: slug, d: String(pick.deposit), m: String(pick.monthly), s: pick.shape }), { own } = pick;
  if (pick.kind !== 1) q.set('k', String(pick.kind));
  if (pick.split) q.set('sp', '1');
  if (own) q.set('own', [...own.rooms, own.living, own.bath].map(dim).join('_') + `_${own.sink}`);
  const c = data.items.filter((i) => pick.chosen[i.key] !== i.first).map((i) => `${i.key}.${short(i.choices[pick.chosen[i.key]].id)}`);
  if (c.length) q.set('c', c.join('_'));
  const off = pick.off.filter((k) => !(pick.built && k === 'washer')); // 싱크대 아래 세탁기가 있으면 늘 빠져 있다
  if (off.length) q.set('off', off.join('_'));
  if (pick.extras.length) q.set('add', pick.extras.join('_'));
  const usual = haveAsIs(pick, data), mine = Object.entries(pick.mine).filter(([k]) => !usual || !pick.have.some((h) => h === k)).map(([k, m]) => [k, m.w, m.d, m.front, ...(m.h ? [m.h] : [])].join('.'));
  if (mine.length) q.set('mine', mine.join('_'));
  if (pick.more.length) q.set('more', pick.more.map((m) => [m.id, m.name, m.w, m.d, m.front, ...(m.h ? [m.h] : [])].join('.')).join('_'));
  if (pick.fixed.length) q.set('fix', pick.fixed.map((f) => [f.id, f.kind, f.w, f.d, f.front, Math.round(f.x), Math.round(f.y), f.turn, ...(f.h || f.swing ? [f.h ?? data.fixtures[f.kind].h] : []), ...(f.swing ? [1] : [])].join('.')).join('_'));
  if (pick.balcony) q.set('b', String(pick.balcony));
  if (pick.built !== builtIn(pick.kind)) q.set('bw', pick.built ? '1' : '0');
  if (!usual) q.set('have', pick.have.join('_') || '0');
  if (!pick.ac) q.set('ac', '0');
  if (pick.ceiling !== data.ceiling) q.set('z', String(pick.ceiling));
  if (at) q.set('at', at.map((p) => [p.id, Math.round(p.rect.x), Math.round(p.rect.y), p.turn].join('.')).join('_'));
  return q.toString();
}

const FAR = 3000; // 집 전체 좌표로 받는 가장 큰 값
const okSpot = (x: number, y: number, turn: number) => [x, y].every((v) => Number.isInteger(v) && v >= 0 && v <= FAR) && [0, 1, 2, 3].includes(turn);

/** 못 읽는 값은 처음 값으로 둔다. 지역이 없으면 우리 주소가 아니라고 보고 null */
export function decode(hash: string, start: Pick, data: PlannerData): Shared | null {
  const q = new URLSearchParams(hash.replace(/^#/, '')), slug = q.get('r') ?? '';
  if (!data.regions.some((r) => r.slug === slug)) return null;
  const parts = (k: string) => (q.get(k) ?? '').split('_').filter(Boolean);
  const num = (k: string, list: number[], or: number) => { const n = Number(q.get(k)); return list.includes(n) ? n : or; };
  const shape = q.get('s') ?? '', kind = (Object.hasOwn(KINDS, q.get('k') ?? '') ? Number(q.get('k')) : 1) as Kind;
  const chosen = { ...start.chosen }, gone: ItemKey[] = [];
  for (const p of parts('c')) {
    const [key, id] = p.split('.'), i = data.items.find((x) => x.key === key);
    if (!i || !id) continue;
    const n = i.choices.findIndex((c) => short(c.id) === id && c.place);
    if (n >= 0) chosen[i.key] = n; else gone.push(i.key);
  }
  const known = (k: string) => data.items.some((i) => i.key === k) || data.extras.some((e) => e.key === k);
  const mine: Record<string, Mine> = {}, more: More[] = [], fixed: Fix[] = [];
  for (const p of parts('mine')) { const [k, ...n] = p.split('.'), m = sizeOf(n.map(Number)); if (known(k) && okMine(m)) mine[k] = m; }
  for (const p of parts('more').slice(0, MAX_MORE)) {
    const [id, name, ...n] = p.split('.'), m = { id, name: cleanName(name ?? ''), ...sizeOf(n.map(Number)) };
    if (/^my\d+$/.test(id) && m.name && okMine(m) && !more.some((x) => x.id === id)) more.push(m);
  }
  for (const p of parts('fix').slice(0, MAX_FIXED)) {
    const [id, k, ...n] = p.split('.'), [w, d, front, x, y, turn, h, swing] = n.map(Number), m = sizeOf(h === undefined ? [w, d, front] : [w, d, front, h]);
    if (/^fix\d+$/.test(id) && Object.hasOwn(data.fixtures, k) && okMine(m) && okSpot(x, y, turn) && !fixed.some((f) => f.id === id)) fixed.push({ id, kind: k as FixKind, ...m, ...(swing === 1 ? { swing: true } : {}), x, y, turn: turn as Fix['turn'] });
  }
  // 적혀 있지 않으면 그 집 종류의 기본값. 원룸과 투룸은 싱크대 아래 세탁기가 있다고 본다
  const built = q.get('bw') === '1' || (q.get('bw') !== '0' && builtIn(kind));
  const pick: Pick = {
    kind, split: kind === 1 && q.get('sp') === '1', deposit: num('d', data.deposits, start.deposit), monthly: num('m', data.rents, start.monthly),
    shape: Object.hasOwn(SHAPES, shape) ? shape as Shape : start.shape, own: ownOf(parts('own'), kind), chosen, mine, more, fixed, balcony: within(Number(q.get('b')), BALCONY) ? Number(q.get('b')) : 0, built, ac: q.get('ac') !== '0',
    have: [...new Set(parts('have'))].filter((k): k is ItemKey => k !== 'washer' && !!mine[k] && data.items.some((i) => i.key === k)), ceiling: within(Number(q.get('z')), CEILING) ? Number(q.get('z')) : data.ceiling,
    off: [...new Set([...parts('off'), ...(built ? ['washer'] : [])])].filter((k) => data.items.some((i) => i.key === k)),
    extras: [...new Set(parts('add'))].filter((k) => data.extras.some((e) => e.key === k)),
  };
  // 원래 있는 살림이 적혀 있지 않으면 그 집 종류의 기본값. 뺐거나 직접 크기를 넣은 것은 그대로 둔다
  if (!q.has('have')) Object.assign(pick, withHave(pick, haveIn(kind).filter((k) => !pick.off.includes(k) && !mine[k]), data));
  // 제품이 바뀌었으면 옮긴 자리가 맞지 않으니 자동으로 다시 놓는다
  return { slug, pick, at: q.has('at') && !gone.length ? places(parts('at'), itemsFor(pick, data)) : null, gone };
}

function ownOf(list: string[], kind: Kind): Pick['own'] {
  const sink = Number(list.at(-1)), dims = list.slice(0, -1).map((p): Dim => { const [w, h] = p.split('x').map(Number); return { w, h }; });
  if (dims.length !== kind + 2 || !within(sink, SINK)) return null;
  const bath = dims.pop()!, living = dims.pop()!;
  return dims.every((d) => okDim(d)) && okDim(living) && okDim(bath, BATH) ? { rooms: dims, living, bath, sink } : null;
}

function places(list: string[], items: Item[]): Placed[] | null {
  const out: Placed[] = [];
  for (const p of list) {
    const [id, ...n] = p.split('.'), [x, y, turn] = n.map(Number), it = items.find((i) => i.id === id);
    if (!it || out.some((o) => o.id === id) || !okSpot(x, y, turn)) return null;
    out.push({ id, turn: turn as Placed['turn'], zones: [], rect: body(it, x, y, turn) });
  }
  return out;
}
