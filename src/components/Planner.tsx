'use client';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { PlannerData, RegionData } from '@/lib/data.ts';
import { center, dimsOf, fitIn, floorSpotHome, isSplit, judgeHome, kindName, kindOf, roomsOf, solveHome, spaceArea, spaceOf, zonesHome, type SpaceId } from '@/lib/home.ts';
import { haveAsIs, haveIn, withHave } from '@/lib/start.ts';
import { airconSpot } from '@/lib/aircon.ts';
import { windowsOf } from '@/lib/windows.ts';
import { leavesOf, openings, worst } from '@/lib/doors.ts';
import type { Issue } from '@/lib/judge.ts';
import { body, type Placed } from '@/lib/layout.ts';
import { MAX_ROOMS, savedRooms, type SavedRoom } from '@/lib/saved.ts';
import { CEILING, decode, encode, type Shared } from '@/lib/share.ts';
import { keepPlaces, type Solved } from '@/lib/solve.ts';
import { builtIn, cellOf, homeFor, isFirst, itemsFor, keyOf, tooTall, withBuilt, type Pick, type View } from '@/lib/start.ts';
import { stepFor } from '@/lib/steps.ts';
import { altsFor, findSwaps, type Alt, type Swap } from '@/lib/swap.ts';
import { toMeasure } from '@/lib/visit.ts';
import { josa, list, manwon } from '@/lib/words.ts';
import type { Shot, Stand } from '@/three/scene.ts';
import { Area } from './Area.tsx';
import { Again } from './Again.tsx';
import { AddPanel } from './AddPanel.tsx';
import { Living } from './Living.tsx';
import { LoadNotice, type Load } from './LoadNotice.tsx';
import { Changed } from './Changed.tsx';
import { Checks } from './Checks.tsx';
import { Fixtures, Options } from './Fixtures.tsx';
import { Hero } from './Hero.tsx';
import { Icon } from './icons.tsx';
import { ItemList } from './ItemList.tsx';
import { KindPlan } from './Plans.tsx';
import { RegionPicks } from './RegionPicks.tsx';
import { RoomPlan } from './RoomPlan.tsx';
import { Rooms } from './Rooms.tsx';
import { FIRST_M2, KIND_LIST, RoomSize } from './RoomSize.tsx';
import { Send } from './Send.tsx';
import { SizeFields } from './SizeFields.tsx';
import { Visit, VisitNote } from './Visit.tsx';
import { Tabs } from './Tabs.tsx';
import { Swaps } from './Swaps.tsx';
import { Wider } from './Wider.tsx';
import { Months, Week } from './When.tsx';

type Props = { data: PlannerData; first: RegionData; start: { pick: Pick; view: View }; photo?: string; severe?: { name: string; monthly: number; count: number; small: number }; cite: ReactNode; fresh: string | null; children: ReactNode };
type Kept = { fixed: Pick['fixed']; built?: boolean; have?: Pick['have']; mine?: Pick['mine']; ac?: boolean };
type Answer = { solved?: Solved; swaps?: Swap[] };
type Job = { key: string; home: View['home']; items: View['items']; alts: Alt[] };

/** 화면이 멈추지 않게 따로 계산한다. 못 쓰는 브라우저에서는 그 자리에서 계산한다. */
function useSolver(done: (key: string, a: Answer) => void) {
  const worker = useRef<Worker | null>(null), cb = useRef(done);
  useEffect(() => { cb.current = done; });
  useEffect(() => () => worker.current?.terminate(), []);
  return useCallback((job: Job) => {
    const here = () => {
      const solved = solveHome(job.home, job.items);
      cb.current(job.key, { solved });
      cb.current(job.key, { swaps: findSwaps(job.home, job.items, solved.left, job.alts) });
    };
    worker.current?.terminate(); // 조건이 바뀌면 앞의 계산은 필요 없다
    try {
      const w = worker.current = new Worker(new URL('../lib/place.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (e: MessageEvent<Answer & { key: string }>) => cb.current(e.data.key, e.data);
      w.onerror = here;
      w.postMessage(job);
    } catch { here(); }
  }, []);
}

const say = (i: Issue, name: (id: string) => string) => {
  const [a, ...by] = i.ids.map(name);
  if (i.kind === 'overlap') return `${josa(a, '과/와')} ${josa(by[0], '이/가')} 겹쳐요`;
  if (i.kind === 'wall') return `${josa(a, '이/가')} 벽을 넘어가요`;
  if (i.kind === 'door') return `${josa(a, '이/가')} 방문 앞을 막아요`;
  if (i.kind === 'path') return `${a}까지 가는 길이 50cm보다 좁아요`;
  const what = i.ids[0].startsWith('to-') ? `${a} 앞에 지나갈 자리` : i.ids[0] === 'sink' ? '싱크대 앞에 설 자리' : i.kind === 'side' ? `${a} 옆으로 지나갈 자리` : a === '냉장고' || a === '세탁건조기' || a === '옷장' || a.startsWith('붙박이장') ? `${a} 문을 열 자리` : `${a} 앞에 비워 둘 자리`;
  return `${what}가 ${by.length ? `${list(by)}에 막혔어요` : '벽에 막혔어요'}`;
};

export function Planner({ data, first, start, photo, severe, cite, fresh, children }: Props) {
  const [region, setRegion] = useState(first);
  const [slug, setSlug] = useState(first.slug);
  const [load, setLoad] = useState<Load>(null);
  const [pick, setPick] = useState(start.pick);
  const [view, setView] = useState(start.view);
  const [moved, setMoved] = useState(false);
  const [late, setLate] = useState<string | null>(null); // 1초 넘게 계산 중인 조건
  const [selected, setSelected] = useState<string | null>(null);
  const [tall, setTall] = useState('170');
  const [on, setOn] = useState<'bed' | 'floor'>('bed');
  const [swapped, setSwapped] = useState<{ before: Pick; after: Pick; text: string; urls: string[] } | null>(null);
  const [opened, setOpened] = useState<{ sent: boolean; gone: string[]; pick: Pick } | null>(null); // 주소로 받은 방
  const [solid, setSolid] = useState(false), shot = useRef<(() => Shot) | null>(null); // 3D로 체험하는 중인지, 지금 모습을 그림으로 받는 곳
  const [first3d, setFirst3d] = useState<Stand>('out'); // 3D를 열 때 처음 보여 줄 체험 방법
  const [tab, setTab] = useState('items');
  const [panel, setPanel] = useState<'add' | 'options' | null>(null); // 그림 위에서 펼친 칸
  const [asking, setAsking] = useState(false); // 휴대폰에서 조건 칸을 펼쳤는지
  const [ajar, setAjar] = useState<string[]>([]); // 문을 열어 둔 살림
  const rooms = savedRooms.use();
  const cache = useRef(new Map([[first.slug, first]]));
  const abort = useRef<AbortController | null>(null);

  const label = useCallback((id: string) => {
    const fix = pick.fixed.find((f) => f.id === id), same = fix ? pick.fixed.filter((f) => f.kind === fix.kind) : [];
    if (fix) return data.fixtures[fix.kind].label + (same.length > 1 ? ` ${same.indexOf(fix) + 1}` : '');
    if (id === 'sink') return '싱크대';
    if (id === 'to-bath') return '화장실 문';
    if (id === 'to-balcony') return '베란다 문';
    if (id.startsWith('to-r')) return `방 ${id.slice(4)} 문`;
    return (data.items.find((i) => i.key === id) ?? data.extras.find((e) => e.key === id))?.label ?? pick.more.find((m) => m.id === id)?.name ?? id;
  }, [data, pick]);
  const goal = useMemo(() => { const r = homeFor(region, pick, data); return r && { ...r, items: itemsFor(pick, data) }; }, [region, pick, data]);
  const goalKey = goal && keyOf(goal.home, goal.items);
  const busy = !!goalKey && goalKey !== view.key, slow = busy && late === goalKey;

  const answer = useSolver((key, { solved, swaps }) => {
    if (!goal || key !== goalKey) return;
    if (swaps) setView((v) => (v.key === key ? { ...v, swaps } : v));
    if (!solved) return;
    setView({ key, home: goal.home, items: goal.items, m2: goal.m2, ...solved, swaps: solved.left.length ? null : [] });
    setMoved(false); setSelected(null);
  });
  const run = () => { if (goal && goalKey) answer({ key: goalKey, home: goal.home, items: goal.items, alts: altsFor(pick, data) }); };
  // 손으로 옮긴 뒤 같은 방에서 살림만 바꾸면 나머지 자리는 그대로 둔다.
  useEffect(() => {
    if (!goal || !goalKey || goalKey === view.key) return;
    if (moved && JSON.stringify(goal.home) === JSON.stringify(view.home)) {
      setView((v) => ({ ...v, key: goalKey, items: goal.items, ...keepPlaces(v, goal.items), swaps: [] }));
      return;
    }
    run();
    const t = setTimeout(() => setLate(goalKey), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goalKey]);

  /** 지역 자료를 가져와 then에 넘긴다. */
  const fetchRegion = async (to: string, then: (r: RegionData) => void) => {
    abort.current?.abort();
    setSlug(to);
    const have = cache.current.get(to), again = () => { void fetchRegion(to, then); };
    if (have) { setLoad(null); then(have); return; }
    const c = abort.current = new AbortController();
    setLoad({ slug: to, state: 'waiting', again });
    const late = setTimeout(() => setLoad({ slug: to, state: 'slow', again }), 1000), stop = setTimeout(() => c.abort('late'), 15000);
    try {
      const res = await fetch(`/data/region/${to}.json`, { signal: c.signal });
      if (!res.ok) throw new Error(String(res.status));
      const got = await res.json() as RegionData;
      cache.current.set(to, got); setLoad(null); then(got);
    } catch { if (abort.current === c) setLoad({ slug: to, state: 'failed', again }); }
    finally { clearTimeout(late); clearTimeout(stop); }
  };
  // 조건을 바꾸면 직접 잰 방 대신 그 조건의 방을 본다
  const go = (to: string) => { void fetchRegion(to, (r) => { setRegion(r); setPick((p) => ({ ...p, own: null })); }); };

  const open = (s: Shared, sent: boolean) => {
    void fetchRegion(s.slug, (r) => {
      setRegion(r); setPick(s.pick); setSelected(null); setMoved(false);
      if (sent || s.gone.length) setOpened({ sent, gone: s.gone.map(label), pick: s.pick });
      const to = s.at && homeFor(r, s.pick, data), items = itemsFor(s.pick, data);
      if (!to || !s.at) return;
      const placed = s.at.map((p) => fitIn(p, to.home));
      setView({ key: keyOf(to.home, items), home: to.home, items, m2: to.m2, placed, left: items.filter((i) => !placed.some((p) => p.id === i.id)).map((i) => i.id), swaps: [] });
      setMoved(true);
    });
  };
  // 주소에 담긴 방을 연다. 같은 탭에 새 주소를 붙여 넣어도 연다.
  useEffect(() => {
    const read = () => { const s = decode(location.hash, start.pick, data), q = new URLSearchParams(location.hash.slice(1)); if (s) { setSolid(q.get('v') === '3d'); open(s, q.has('sent')); } };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 새로고침하거나 주소를 복사해도 보던 방이 남게 주소를 맞춰 둔다.
  const code = encode({ slug: region.slug, pick, at: moved ? view.placed : null }, data) + (solid ? '&v=3d' : '');
  useEffect(() => {
    if (load) return;
    const t = setTimeout(() => {
      const same = code === encode({ slug: first.slug, pick: start.pick, at: null }, data);
      try { history.replaceState(null, '', same ? location.pathname + location.search : `#${code}`); } catch { /* 너무 자주 바꾸면 막는 브라우저가 있다 */ }
    }, 500);
    return () => clearTimeout(t);
  }, [code, load, data, first, start]);

  const measure = () => { setSolid(false); setPick((p) => ({ ...p, own: p.own ?? dimsOf(p.kind, p.shape, goal?.median ?? FIRST_M2[p.kind], data.shares, p.split) })); toTab('room', '#room-set'); };
  const change = (id: string, f: (p: Placed) => Placed) => {
    const now = view.placed.find((p) => p.id === id);
    if (!now) return;
    const next = f(now);
    setMoved(true);
    setView((v) => ({ ...v, placed: v.placed.map((p) => (p.id === id ? next : p)) }));
    // 붙박이는 옮긴 자리를 기억해서, 다시 놓아도 그 자리에 둔다
    if (pick.fixed.some((x) => x.id === id)) setPick((p) => ({ ...p, fixed: p.fixed.map((x) => (x.id === id ? { ...x, x: next.rect.x, y: next.rect.y, turn: next.turn } : x)) }));
  };
  const clamp = (p: Placed) => fitIn(p, view.home);
  const move = (id: string, x: number, y: number) => change(id, (p) => clamp({ ...p, rect: { ...p.rect, x, y } }));
  const turn = (id: string) => change(id, (p) => {
    const it = view.items.find((i) => i.id === id)!, t = ((p.turn + 1) % 4) as Placed['turn'];
    const r = body(it, 0, 0, t);
    return clamp({ ...p, turn: t, rect: { ...r, x: p.rect.x + (p.rect.w - r.w) / 2, y: p.rect.y + (p.rect.h - r.h) / 2 } });
  });
  const remove = (id: string) => {
    setSelected(null);
    setPick((p) => p.extras.includes(id) ? { ...p, extras: p.extras.filter((x) => x !== id) } : p.more.some((m) => m.id === id) ? { ...p, more: p.more.filter((m) => m.id !== id) }
      : p.fixed.some((f) => f.id === id) ? { ...p, fixed: p.fixed.filter((f) => f.id !== id) } : { ...p, off: [...p.off, id] });
  };
  const bring = (id: string, to: SpaceId = 'living') => {
    const it = view.items.find((i) => i.id === id)!, next = center(view.home, it, to);
    if (view.placed.some((p) => p.id === id)) { change(id, () => next); return; }
    setMoved(true); setSelected(id);
    setView((v) => ({ ...v, left: v.left.filter((x) => x !== id), placed: [...v.placed, next] }));
  };

  const swap = (s: Swap) => {
    const after = { ...pick, chosen: { ...pick.chosen, ...Object.fromEntries(s.changes.map((c) => [c.key, c.to])) } };
    const what = list(s.changes.map((c) => { const i = data.items.find((x) => x.key === c.key)!; return `${i.label} ${i.choices[c.to].rank}위`; }));
    setMoved(false); setPick(after); setSwapped({ before: pick, after, text: `${what}로 바꿔서 놓았어요.`, urls: s.changes.map((c) => data.items.find((x) => x.key === c.key)!.question.url) });
  };

  // 에어컨과 창은 벽에 붙은 것이라, 손으로 살림을 옮기는 동안에는 자리를 바꾸지 않는다
  const air = useMemo(() => { const at = pick.ac ? airconSpot(view.home, view.placed, view.items, data.aircon, pick.ceiling) : null; return at && { ...at, ...data.aircon }; }, [pick.ac, pick.ceiling, view.home, view.key, data]);
  const wins = useMemo(() => windowsOf(view.home, view.placed, view.items, air), [view.home, view.key, air]);
  const issues = useMemo(() => (moved ? judgeHome(view.home, view.placed, view.items) : []), [moved, view]);
  const zones = useMemo(() => {
    const now = zonesHome(view.home, view.placed, view.items);
    return Object.fromEntries(view.placed.map((p) => [p.id, !moved && p.zones.length ? p.zones : now[p.id] ?? []]));
  }, [moved, view]);

  // 문짝마다 어디까지 열리는지. 연 살림만 그린다.
  const opens = useMemo(() => openings(view.home, view.placed, view.items), [view]), withDoors = Object.keys(opens);
  const doors = useMemo(() => Object.fromEntries(Object.entries(opens).filter(([id]) => ajar.includes(id))), [opens, ajar]);
  const shut = (id: string) => { const o = worst(opens[id]); return o && { id, angle: o.angle, by: o.by === 'wall' ? '벽' : label(o.by!) }; };
  const stuck = Object.keys(doors).map(shut).filter((x) => x !== null), allOpen = withDoors.length > 0 && withDoors.every((id) => ajar.includes(id));
  const toggle = (id: string) => setAjar((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
  /** 메뉴를 열고 그 칸으로 옮긴다 */
  const toTab = (id: string, at: string) => { setTab(id); requestAnimationFrame(() => { const el = document.querySelector<HTMLElement>(at); el?.scrollIntoView({ block: matchMedia('(max-width: 1023px)').matches ? 'start' : 'nearest' }); if (el?.matches('input')) el.focus({ preventScroll: true }); }); };
  // 휴대폰에서 3D를 여는 동안에는 맨 위 그림을 접는다. 접거나 펼 때 보던 자리가 밀리지 않게 한다.
  const modesAt = useRef<number | null>(null);
  useLayoutEffect(() => {
    const before = modesAt.current, after = document.querySelector('.modes')?.getBoundingClientRect().top;
    modesAt.current = null;
    if (before !== null && after !== undefined && Math.abs(after - before) > 1) scrollBy({ top: after - before, behavior: 'instant' });
  }, [solid]);
  // 놓는 일은 위에서 본 그림에서만 하고, 3D에서는 놓은 그대로 체험한다
  const see = (to3d: boolean, how: Stand = 'out') => { modesAt.current = document.querySelector('.modes')?.getBoundingClientRect().top ?? null; setSelected(null); setFirst3d(how); setSolid(to3d); };
  // 3D를 열면 그림과 단추가 한 화면에 들어오게 옮기고, 초점은 보는 방법으로 보낸다.
  const open3d = (how: Stand = 'out') => {
    see(true, how);
    requestAnimationFrame(() => { const m = document.querySelector('.modes'); m?.querySelector<HTMLElement>('input:checked')?.focus({ preventScroll: true }); m?.scrollIntoView({ block: 'start' }); });
  };

  const cm = Math.min(220, Math.max(100, Number(tall) || 170));
  const bed = view.placed.some((p) => p.id === 'bed') ? view.items.find((i) => i.id === 'bed') : undefined;
  const place = bed ? on : 'floor';
  const spot = useMemo(() => (place === 'floor' ? floorSpotHome(view.home, view.placed, cm) : null), [place, view, cm]);
  const lie = place === 'bed' ? { tall: cm, on: 'bed' as const } : spot && { tall: cm, on: spot };

  const all = view.swaps?.some((s) => s.gets.length === view.left.length);
  const many = pick.kind > 1 || pick.split, where = many ? '집' : '방', kindOfHome = kindName(pick.kind, pick.split);
  const n = view.items.filter((i) => !i.pin).length, k = n - view.left.length, left = view.left.map(label);
  const near = !goal ? data.rents.filter((m) => cellOf(region, { ...pick, monthly: m })[0] >= 10).sort((a, b) => Math.abs(a - pick.monthly) - Math.abs(b - pick.monthly))[0] : undefined;
  const high = tooTall(view.items, pick.ceiling), tops = view.items.filter((i) => !i.pin && view.placed.some((p) => p.id === i.id)).sort((a, b) => b.h! - a.h!), rough = tops.filter((i) => i.rough).map((i) => label(i.id));
  const title = !n ? `${where}이 비어 있어요`
    : moved && issues.length ? `옮긴 자리에서 ${issues.length}곳이 걸려요`
    : high.length ? `${josa(list(high.map((i) => label(i.id))), '이/가')} 천장보다 높아요`
    : !left.length ? `살림 ${n}개가 다 들어가요`
    : left.length === 1 && !moved ? `${josa(left[0], '을/를')} 빼면 ${k}개가 들어가요` : `${n}개 중 ${k}개를 놓았어요`;
  const note = !n ? '가구 메뉴에서 놓을 살림을 켜 주세요.'
    : moved && issues.length ? null
    : high.length ? `${high.map((i) => `${label(i.id)} 높이는 ${i.h}cm`).join(', ')}, 천장은 ${pick.ceiling}cm예요. 더 낮은 제품으로 바꾸거나 빼 주세요.`
    : !left.length ? (moved ? '옮긴 자리도 괜찮아요. 문을 열고 지나갈 자리가 남아요.' : '문을 열고 지나갈 자리까지 남겨 두었어요.')
    : moved ? `${josa(list(left), '은/는')} 아직 ${where} 밖에 있어요.`
    : left.length === 1 ? `${left[0]} 자리는 못 찾았어요. ${all ? '제품을 바꾸면 들어가요.' : pick.own ? '직접 놓아 보세요.' : `${where} 모양을 바꾸거나 직접 놓아 보세요.`}` : `${josa(list(left), '은/는')} 자리를 못 찾았어요. ${all ? '제품을 바꾸면 다 들어가요.' : '직접 놓아 보세요.'}`;
  const cond = `보증금 ${manwon(pick.deposit)}에 월세 ${manwon(pick.monthly)}`;
  const about = pick.own ? `직접 잰 ${kindOfHome}${many ? '' : ` ${(pick.own.rooms[0].w / 100).toFixed(1)}m x ${(pick.own.rooms[0].h / 100).toFixed(1)}m`}` : `${region.name}에서 ${cond}으로 구할 ${kindOfHome}`;
  const visitName = pick.own ? `직접 잰 ${kindOfHome}` : `${region.name} 월세 ${manwon(pick.monthly)} ${kindOfHome}`;
  const own = JSON.stringify(pick.own), pins = JSON.stringify(pick.fixed), extra = JSON.stringify([pick.balcony, pick.built, pick.ac, pick.have]);
  const now = rooms.find((r) => JSON.stringify(r.fixed) === pins && JSON.stringify([r.balcony ?? 0, !!r.built, r.ac ?? true, r.have ?? []]) === extra && (r.own ? JSON.stringify(r.own) === own
    : !pick.own && r.from?.slug === region.slug && r.from.kind === pick.kind && !!r.from.split === pick.split && r.from.deposit === pick.deposit && r.from.monthly === pick.monthly && r.from.shape === pick.shape))?.id ?? null;
  const save = () => {
    if (rooms.length >= MAX_ROOMS) return `방은 ${MAX_ROOMS}개까지 담을 수 있어요. 비교 메뉴에서 하나를 지우고 담아 주세요.`;
    const { deposit, monthly, shape, kind, split, fixed, ceiling, balcony, built, have, ac } = pick, mine = rooms.filter((r) => r.own).length + 1;
    savedRooms.write([...rooms, { id: Date.now().toString(36), name: pick.own ? `직접 잰 ${kindOfHome} ${mine}` : `${region.name} 월세 ${monthly}`, home: view.home, own: pick.own, fixed, ceiling, balcony, built, have, ac, mine: Object.fromEntries(have.map((k) => [k, pick.mine[k]])), from: pick.own ? null : { slug: region.slug, kind, split, deposit, monthly, shape } }]);
    return '방을 담았어요. 비교 메뉴에서 나란히 볼 수 있어요. 직접 보러 간다면 아래에서 잴 것과 날도 정해 두세요.';
  };
  /** 담아 둔 집에 원래 있던 것으로 바꾼다. 지금 방에 있던 것은 두고 온다 */
  const roomPick = (r: Kept): Pick => ({ ...withBuilt(pick, !!r.built), fixed: r.fixed, have: r.have ?? [], ac: r.ac ?? true, mine: { ...Object.fromEntries(Object.entries(pick.mine).filter(([k]) => !pick.have.some((h) => h === k))), ...r.mine } });
  const openRoom = (r: SavedRoom) => {
    const base = { slug: r.from?.slug ?? region.slug, gone: [], at: null };
    open({ ...base, pick: { ...roomPick(r), balcony: r.balcony ?? 0, ceiling: r.ceiling ?? data.ceiling, ...(r.from ? { ...r.from, split: !!r.from.split, own: null } : { own: r.own, kind: kindOf(r.home), split: isSplit(r.home) }) } }, false);
    document.querySelector('.ask')?.scrollIntoView({ block: 'start' });
  };
  // 옵션을 손대지 않았으면 그 집 종류에 흔한 것으로 바꾼다
  const usual = (p: Pick, kind: Pick['kind']) => { const q = p.built === builtIn(p.kind) && p.built !== builtIn(kind) ? withBuilt(p, builtIn(kind)) : p; return haveAsIs(p, data) ? withHave(q, haveIn(kind), data) : q; };
  const setKind = (kind: Pick['kind'], split: boolean) => setPick({ ...usual(pick, kind), kind, split, own: pick.own && dimsOf(kind, pick.shape, FIRST_M2[kind], data.shares, split) });
  const sido = data.regions.find((r) => r.slug === slug)!.sido, regionName = (s: string) => data.regions.find((r) => r.slug === s)?.name;
  // 그림에 놓인 것 가운데 AI가 추천한 제품. 직접 잰 것과 일반 크기는 세지 않는다.
  const fromAi = data.items.filter((i) => !pick.mine[i.key] && view.placed.some((p) => p.id === i.key)), allFirst = fromAi.every((i) => i.choices[pick.chosen[i.key]].rank === 1);
  // 원룸에 1위 살림을 그대로 놓을 때만 좁은 방을 세어 두었다
  const tight = goal && goal.count >= 10 && goal.small > 0 && isFirst(pick, data) ? goal : null;
  // 누른 줄은 사라지므로 초점을 결과로 옮긴다
  const lower = (monthly: number) => { setPick({ ...pick, monthly }); document.querySelector<HTMLElement>('.result h2')?.focus({ preventScroll: true }); };
  const name = region.name, sel = selected && view.placed.find((p) => p.id === selected);
  // 휴대폰에서는 고른 살림의 단추가 화면 아래에 붙는다. 그림이 그 뒤로 들어가지 않게 올린다.
  useEffect(() => { if (selected && matchMedia('(max-width: 1023px)').matches) document.querySelector('.plan')?.scrollIntoView({ block: 'nearest' }); }, [selected]);

  return (
    <>
      <div className={solid ? 'ask ask-3d' : 'ask'}>
        <Hero photo={photo} week={data.week} bed={!!bed} finding={busy && !pick.off.includes('bed')} onLie={() => open3d('lie')} />
        {severe && <div className="find">
          <button type="button" onClick={() => toTab('picks', '#narrow')}><strong>{severe.name} 월세 {manwon(severe.monthly)} 방 {severe.count}건 중 {severe.small}건은 AI 추천 살림을 다 놓기에 좁아요</strong><Icon name="right" size={20} /></button>
          <p className="sub">{cite}</p>
        </div>}
        <Again data={data} fresh={fresh} onOpen={toTab} />
        <button type="button" className="cond" aria-expanded={asking} aria-controls="terms" onClick={() => setAsking(!asking)}>
          <span><b>{regionName(slug)} {kindOfHome}</b> 보증금 {manwon(pick.deposit)}, 월세 {manwon(pick.monthly)}</span><span className="cond-go">{asking ? '접기' : '바꾸기'}<Icon name={asking ? 'up' : 'down'} size={16} /></span>
        </button>
        <div className={asking ? 'terms terms-on' : 'terms'} id="terms">
          <label>시도<select value={sido} onChange={(e) => go(data.sidos.find((s) => s.name === e.target.value)!.first)}>{data.sidos.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}</select></label>
          <label>시군구<select value={slug} onChange={(e) => go(e.target.value)}>{data.regions.filter((r) => r.sido === sido).map((r) => <option key={r.slug} value={r.slug}>{r.gu}{r.alias && ` (${r.alias})`}</option>)}</select></label>
          <label>보증금<select value={pick.deposit} onChange={(e) => setPick({ ...pick, own: null, deposit: +e.target.value })}>{data.deposits.map((d) => <option key={d} value={d}>{manwon(d)}</option>)}</select></label>
          <label>월세<select value={pick.monthly} onChange={(e) => setPick({ ...pick, own: null, monthly: +e.target.value })}>{data.rents.map((m) => <option key={m} value={m}>{manwon(m)}</option>)}</select></label>
          <div className="plans kinds" role="radiogroup" aria-label="집 종류">
            {KIND_LIST.map(([x, s]) => <label key={`${x}${s}`}><input type="radio" name="kind" checked={pick.kind === x && pick.split === s} onChange={() => setKind(x, s)} /><KindPlan kind={x} split={s} /><span>{kindName(x, s)}</span></label>)}
          </div>
        </div>
        <Wider step={load ? null : stepFor(region.steps, data.stepDeposit, pick)} gu={data.regions.find((r) => r.slug === region.slug)!.gu} onPick={lower} />
      </div>

      <div className="split app">
        <div className="main">
        <section className="room" aria-label="방에 놓아 보기">
          <VisitNote code={code} onMeasure={measure} />
          <LoadNotice load={load} to={load ? regionName(load.slug)! : ''} now={name} />
          {opened && opened.pick === pick && <p className="notice" role="status">{opened.sent && '보내 준 방을 그대로 열었어요. '}{opened.gone.length > 0 && `${josa(list(opened.gone), '은/는')} 이번 주 순위에서 빠져서 1위 제품으로 바꿔 놨어요.`}</p>}
          {!goal ? (
            <div className="empty">
              <Icon name="room" size={32} />
              <h2>{name}에는 이 조건으로 맺은 {kindOfHome} 계약이 없어요</h2>
              <p><Months ym={data.months} /> 기록을 찾아봤어요.{near ? '' : ' 보증금이나 지역을 바꿔 보세요.'}</p>
              {near && <button type="button" className="dt-btn dt-btn--weak" onClick={() => setPick({ ...pick, monthly: near })}>월세 {manwon(near)}으로 보기</button>}
              <button type="button" className="dt-btn dt-btn--ghost" onClick={() => setPick({ ...pick, own: dimsOf(pick.kind, pick.shape, FIRST_M2[pick.kind], data.shares, pick.split) })}>직접 잰 크기로 놓기</button>
            </div>
          ) : (
            <>
              <RoomPlan name={about} busy={busy} air={air} wins={wins} home={view.home} placed={view.placed} outside={view.left} items={view.items} issues={issues} zones={zones} label={label} selected={selected} lie={lie}
                onSelect={setSelected} onMove={move} onTurn={turn} onRemove={remove} onBring={bring} doors={doors}
                solid={solid ? { first: first3d, ceiling: pick.ceiling, mattress: data.mattress, sink: data.fixtures.sink.h, shot, openable: withDoors, tall: cm, onDoor: toggle } : null} onMode={(to3d) => { if (to3d) { setPanel(null); open3d(); } else see(false); }}
                opened={panel} onPanel={(id) => { if (solid && id === 'add') see(false); setPanel(panel === id ? null : id); }}
                panel={panel === 'add' && !solid ? <AddPanel data={data} pick={pick} onPick={setPick} onClose={() => setPanel(null)} onOwn={() => toTab('items', '.add-name input')} />
                  : panel === 'options' ? <div className="adder" id="adder"><Options data={data} pick={pick} home={view.home} onPick={setPick} /><div className="adder-end"><button type="button" className="dt-btn dt-btn--ghost" onClick={() => toTab('room', '#fixtures')}>싱크대나 기둥 넣기</button><button type="button" className="dt-btn dt-btn--weak" onClick={() => setPanel(null)}>닫기</button></div></div> : null}
                after={!busy && !moved && view.left.length > 0 && <Swaps data={data} pick={pick} swaps={view.swaps} label={label} onSwap={swap} />}
                tools={<>
              <div className={sel ? 'tools tools-on' : 'tools'}>
                {sel ? (
                  <>
                    <b>{label(sel.id)}</b>
                    <div className="keys">
                      {([['left', '왼쪽으로', -10, 0], ['up', '위로', 0, -10], ['down', '아래로', 0, 10], ['right', '오른쪽으로', 10, 0]] as const).map(([i, t, x, y]) =>
                        <button key={i} type="button" className="dt-btn dt-btn--weak dt-btn--icon" aria-label={`${label(sel.id)} ${t} 10cm 옮기기`} onClick={() => move(sel.id, sel.rect.x + x, sel.rect.y + y)}><Icon name={i} /></button>)}
                    </div>
                  </>
                ) : !solid && <p className="sub">점선은 문을 열고 지나갈 자리예요.{air && ' 벽에 붙은 얇은 점선 상자는 에어컨이에요.'}</p>}
                {(sel || moved || withDoors.length > 0) && (
                  <div className="keys">
                    {sel && opens[sel.id] ? <button type="button" className="dt-btn dt-btn--weak" onClick={() => toggle(sel.id)}><Icon name="door" />{ajar.includes(sel.id) ? '문 닫기' : '문 열기'}</button>
                      : !sel && withDoors.length > 0 && <button type="button" className="dt-btn dt-btn--ghost" onClick={() => setAjar(allOpen ? [] : withDoors)}><Icon name="door" />{allOpen ? '문 모두 닫기' : '문 모두 열어 보기'}</button>}
                    {sel && <button type="button" className="dt-btn dt-btn--weak" onClick={() => turn(sel.id)}><Icon name="turn" />돌리기</button>}
                    {sel && <button type="button" className="dt-btn dt-btn--weak" onClick={() => remove(sel.id)}>빼기</button>}
                    {sel && view.home.spaces.length > 1 && <label className="to-room"><span>놓을 곳</span><select value={spaceOf(view.home, sel.rect).id} onChange={(e) => bring(sel.id, e.target.value as SpaceId)}>{view.home.spaces.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
                    {moved && !solid && <button type="button" className="dt-btn dt-btn--ghost" onClick={run}>알아서 다시 놓기</button>}
                  </div>
                )}
              </div>

              <div role="status" className="doors">
                {Object.keys(doors).length > 0 && <>
                  {stuck.length ? <ul>{stuck.map((o) => <li key={o.id}><b>{label(o.id)} 문이 {o.by}에 걸려요.</b> {o.angle < 5 ? '거의 열리지 않아요.' : `${o.angle}도까지만 열려요.`}</li>)}</ul> : <p><b>{list(Object.keys(doors).map(label))} 문이 끝까지 열려요.</b></p>}
                  {Object.keys(doors).some((id) => ['wardrobe', 'fridge'].includes(id)) && <p className="sub">문짝 수와 여는 방향은 어림했어요.</p>}
                </>}
              </div>
                </>}
                result={<div className="result" role="status">
                <h2 tabIndex={-1}>{slow ? '놓을 자리를 찾고 있어요' : title}</h2>
                {slow ? <p>금방 끝나요.</p> : note && <p>{note}</p>}
                {!slow && !moved && tight && <p className="tight">같은 조건 방 {tight.count.toLocaleString('ko')}건 중 <b>적어도 {tight.small.toLocaleString('ko')}건은 다 놓기에 좁아요.</b></p>}
                {swapped && swapped.after === pick && !busy && <p className="undo"><span>{swapped.text} {swapped.urls.map((u) => <a key={u} href={u} className="sub">GenRank <Week t={data.week} /> </a>)}</span><button type="button" autoFocus className="dt-btn dt-btn--ghost dt-btn--s" onClick={() => { setMoved(false); setPick(swapped.before); setSwapped(null); }}>되돌리기</button></p>}
                {!slow && moved && issues.length > 0 && <ul>{issues.map((i) => { const o = i.kind === 'front' ? shut(i.ids[0]) : null; return <li key={i.kind + i.ids}>{say(i, label)}{o && `. 문이 ${o.angle}도까지만 열려요`}</li>; })}</ul>}
              </div>}>
                {fromAi.length > 0 && <p className="from">AI가 {allFirst ? '1위로 꼽은' : '추천한'} 살림 {fromAi.length}개, 실제 크기예요. GenRank <Week t={data.week} /> 순위 {fromAi.map((i, n) => <span key={i.key}>{n > 0 && ', '}<a href={i.question.url}>{i.label}</a></span>)}</p>}
                {roomsOf(view.home).length === 1 ? <p className="scale num">방 가로 {(view.home.spaces[0].room.w / 100).toFixed(1)}m, 세로 {(view.home.spaces[0].room.h / 100).toFixed(1)}m, 살림 놓을 바닥 <Area v={view.m2} /></p>
                  : <p className="scale num">{roomsOf(view.home).map((s, i) => <span key={s.id}>{i > 0 && ', '}{s.name} <Area v={Math.round(spaceArea(s) * 10) / 10} /></span>)}</p>}
                {solid && tops.length > 0 && <div className="heights">
                  <p className="num">{pick.fixed.length > 0 && '원래 있는 것을 빼면 '}{josa(label(tops[0].id), '이/가')} 가장 높아요. {tops[0].h}cm{pick.ceiling > tops[0].h! ? `이고 천장까지 ${pick.ceiling - tops[0].h!}cm 남아요.` : '예요.'}</p>
                  {rough.length > 0 && <p className="sub">{`${josa(list(rough), '은/는')} 높이를 아직 몰라서 어림해 그렸어요.`}</p>}
                </div>}
                {!pick.own && goal.count < 10 && <p className="share">계약 {goal.count}건뿐이라 실제 방과 많이 다를 수 있어요.</p>}
              </RoomPlan>

              <Send data={data} view={view} title={title} about={about} own={!!pick.own} main={!view.swaps?.length || moved} saved={now !== null} label={label} onSave={save} onVisit={() => toTab('checks', '#visit')} shot={shot}
                link={() => `${location.origin}${location.pathname}#${code}&sent=1`} />

            </>
          )}
        </section>
        </div>

        <Tabs now={tab} onTab={setTab} result={!goal ? null : slow ? '놓을 자리를 찾고 있어요' : title} tabs={[
          { id: 'items', name: '가구', icon: 'sofa', body: <ItemList data={data} pick={pick} left={goal ? view.left : []} where={where} onPick={setPick} /> },
          { id: 'room', name: '방 설정', icon: 'room', body: !goal ? <section className="block"><h2>방 설정</h2><p>이 조건으로 맺은 계약이 없어요. 위에서 지역이나 월세를 바꾸면 방 크기를 정할 수 있어요.</p></section> : (
            <section className="block" aria-labelledby="room-set">
              <h2 id="room-set">방 설정</h2>
              <RoomSize data={data} pick={pick} m2={goal.median ?? FIRST_M2[pick.kind]} onShape={(shape) => setPick({ ...pick, shape })} onOwn={(own) => setPick({ ...pick, own })} />
              <Options data={data} pick={pick} home={view.home} onPick={setPick} />
              <Fixtures data={data} pick={pick} home={view.home} label={label} onPick={setPick} />

              <div className="lie ceil">
                  <SizeFields name="천장" value={{ ceiling: pick.ceiling }} fields={[{ key: 'ceiling', label: '천장 높이', ...CEILING }]} onChange={(v) => setPick({ ...pick, ...v })} />
                  <p className="sub">{pick.ceiling === data.ceiling ? '계약 기록에 없어서 어림한 높이예요.' : '넣은 높이로 그렸어요.'}</p>
              </div>
              <div className="lie">
                <h3>내 키로 누워 보기</h3>
                <div className="lie-row">
                  <label className="tall">키<input type="number" inputMode="numeric" min={100} max={220} value={tall} onChange={(e) => setTall(e.target.value)} onBlur={() => setTall(String(cm))} /><span>cm</span></label>
                  <div className="dt-seg" role="radiogroup" aria-label="누울 곳">
                    <label><input type="radio" name="on" checked={place === 'bed'} disabled={!bed} onChange={() => setOn('bed')} /><span>침대</span></label>
                    <label><input type="radio" name="on" checked={place === 'floor'} onChange={() => setOn('floor')} /><span>바닥</span></label>
                  </div>
                </div>
                <p role="status">{place === 'bed' && bed ? (bed.d - cm >= 10 ? `침대 길이가 ${bed.d}cm라 누우면 ${bed.d - cm}cm가 남아요.` : `침대 길이가 ${bed.d}cm라 발이 닿거나 나올 수 있어요.`)
                  : spot ? '살림 사이 바닥에도 누울 자리가 있어요.' : '이 키로는 바닥에 누울 자리를 못 찾았어요.'}</p>
              </div>

              <div className="basis">
                {pick.own ? <p>직접 넣은 크기로 그렸어요. 방과 화장실이 놓인 순서는 실제와 다를 수 있어요.</p> : (
                  <>
                    <p>{name}에서 보증금 {manwon(pick.deposit)} 이하, 월세 {pick.monthly - 10}만 원 초과 {manwon(pick.monthly)} 이하로 맺은 {kindOfHome} 계약 {goal.count.toLocaleString('ko')}건의 가운데 크기는 전용면적 <Area v={goal.median!} j="예요" />. </p>
                    <p>출처 <a href="https://rt.molit.go.kr/">국토교통부 실거래가</a>, <Months ym={data.months} /></p>
                    <details><summary>어떻게 그렸는지 보기</summary><div className="why">
                    <p>{many ? <>그 안에 {pick.split ? '방, 주방, 화장실을' : `방 ${pick.kind}개와 거실 겸 주방, 화장실을`} 나눠 그렸어요.</> : <>전용면적에는 화장실과 주방도 들어가서, 어림한 몫 <Area v={data.bathKitchenEntry} j="를" /> 화장실, 주방, 현관으로 그렸어요.</>}</p>
                    {pick.split && <p>계약 기록에는 분리형인지 적혀 있지 않아서 원룸 계약을 모두 셌어요. 주방과 화장실은 LH 행복주택 평면의 면적표를 보고 어림했어요.</p>}
                    <p>계약 기록에는 방 개수가 없어요. 전용면적 <Area v={data.limits[1]} />까지를 원룸, <Area v={data.limits[2]} />까지를 투룸, 그보다 크면 쓰리룸으로 봤어요.</p>
                    <p>지난 계약 기록이라 지금 나온 매물과 달라요. {where} 모양과 화장실, 주방 자리는 어림해서 그린 것이고 실제 도면이 아니에요.</p>
                    </div></details>
                  </>
                )}
              </div>
            </section>
          ) },
          { id: 'picks', name: '추천', icon: 'star', body: <>
            <Changed data={data} chosen={pick.chosen} onPut={(chosen) => { setMoved(false); setPick({ ...pick, chosen }); }} />
            {goal && <Living data={data} now={{ kind: pick.kind, split: pick.split, balcony: pick.balcony > 0, built: pick.built, closet: pick.fixed.some((f) => f.kind === 'closet'), on: view.placed.map((p) => p.id), left: view.left }} />}
            {children}
            <RegionPicks more region={region} week={data.week} />
          </> },
          { id: 'checks', name: '확인', icon: 'check', body: <>{goal && <Visit name={visitName} list={toMeasure(view.home, view.items, view.placed, view.left, label)} code={code} onMeasure={measure} />}<Checks data={data} on={view.placed.map((p) => p.id)} /></> },
          { id: 'rooms', name: '비교', icon: 'rooms', count: rooms.length, body: rooms.length ? <Rooms rooms={rooms} itemsWith={(r) => itemsFor(roomPick(r), data)} known={moved || busy ? null : view} now={now} label={label} onOpen={openRoom} />
            : <section className="block"><h2 id="rooms">담아 둔 방 비교</h2><p>마음에 드는 방을 담으면 여기서 나란히 볼 수 있어요. 방 그림 아래에 담기 단추가 있어요.</p></section> },
        ]} />
      </div>
    </>
  );
}
