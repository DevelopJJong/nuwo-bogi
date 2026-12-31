// 비교하려고 담아 둔 집과, 지난번에 고른 살림, 넓이 단위
import type { ItemKey } from './furnish.ts';
import type { Dims, Home, Kind } from './home.ts';
import type { Shape } from './rooms.ts';
import type { Fix, Mine } from './start.ts';
import { makeStore } from './store.ts';
import { isDay } from './visit.ts';

/** from: 계약 기록으로 그린 집이면 그 조건. own: 직접 잰 집이면 그 치수. fixed: 그 집에 있는 붙박이 */
export type SavedRoom = { id: string; name: string; home: Home; from: { slug: string; kind: Kind; deposit: number; monthly: number; shape: Shape; split?: boolean } | null; own: Dims | null; fixed: Fix[]; ceiling?: number; balcony?: number; built?: boolean; have?: ItemKey[]; mine?: Record<string, Mine>; ac?: boolean };
export const MAX_ROOMS = 6;
const isRoom = (v: unknown): v is SavedRoom => {
  const r = v as SavedRoom;
  return !!r && typeof r.id === 'string' && typeof r.name === 'string' && Array.isArray(r.home?.spaces) && r.home.spaces.length > 0 && Array.isArray(r.fixed) && (!!r.from || !!r.own);
};

export const savedRooms = makeStore<SavedRoom[]>('nuwo-bogi:homes', [], (v): v is SavedRoom[] => Array.isArray(v) && v.every(isRoom));

export type Last = { week: string; picks: Partial<Record<ItemKey, { id: string; name: string; rank: number }>> };
export const lastPicks = makeStore<Last | null>('nuwo-bogi:last', null, (v): v is Last | null => v === null || (typeof (v as Last)?.week === 'string' && typeof (v as Last).picks === 'object'));

/** 방 보러 가는 날. code: 그때 보던 방의 주소, list: 그날 잴 것 */
export type VisitDay = { date: string; name: string; code: string; list: string[] };
export const visitStore = makeStore<VisitDay | null>('nuwo-bogi:visit', null, (v): v is VisitDay | null => { const d = v as VisitDay; return v === null || (isDay(d?.date) && typeof d.name === 'string' && typeof d.code === 'string' && Array.isArray(d.list) && d.list.every((x) => typeof x === 'string')); });

export type Unit = 'm2' | 'py';
/** 화면 밝기. auto는 기기 설정을 따른다. */
export const themeStore = makeStore<'auto' | 'light' | 'dark'>('nuwo-bogi:theme', 'auto', (v): v is 'auto' | 'light' | 'dark' => v === 'auto' || v === 'light' || v === 'dark');
export const unitStore = makeStore<Unit>('nuwo-bogi:unit', 'py', (v): v is Unit => v === 'm2' || v === 'py');
