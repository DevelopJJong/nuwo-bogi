import type { ReactNode } from 'react';
import type { Shape } from '@/lib/rooms.ts';

/** 고르는 칸에 쓰는 작은 평면. 고른 것만 바닥이 노랗다. */
const Small = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 44 30" width="44" height="30" aria-hidden="true">{children}</svg>;
const KINDS = {
  '1': { floor: 'M2 2h40v17H2z', tile: 'M2 19h40v9H2z', wall: 'M2 19h40M17 19v9' },
  '1s': { floor: 'M2 2h40v17H2z', tile: 'M2 19h40v9H2z', wall: 'M2 19h40M27 2v17M17 19v9' },
  '2': { floor: 'M2 2h40v14H2zM2 16h27v12H2z', tile: 'M29 16h13v12H29z', wall: 'M2 16h40M22 2v14M29 16v12' },
  '3': { floor: 'M2 2h40v14H2zM2 16h27v12H2z', tile: 'M29 16h13v12H29z', wall: 'M2 16h40M15.300 2v14M28.700 2v14M29 16v12' },
};
export const KindPlan = ({ kind, split }: { kind: 1 | 2 | 3; split: boolean }) => {
  const k = KINDS[`${kind}${split ? 's' : ''}` as keyof typeof KINDS];
  return <Small><path d={k.floor} className="mp-floor" /><path d={k.tile} className="mp-tile" /><path d={`M2 2h40v26H2z${k.wall}`} className="mp-wall" /></Small>;
};
const SHAPE: Record<Shape, string> = { box: 'M9 3h26v24H9z', long: 'M2 7h40v16H2z', ell: 'M5 3h21v11h13v13H5z' };
export const ShapePlan = ({ shape }: { shape: Shape }) => <Small><path d={SHAPE[shape]} className="mp-floor" /><path d={SHAPE[shape]} className="mp-wall" /></Small>;
