'use client';
import { SizeFields } from './SizeFields.tsx';
import { ShapePlan } from './Plans.tsx';
import type { PlannerData } from '@/lib/data.ts';
import { dimsOf, type Dims } from '@/lib/home.ts';
import { SHAPES, type Shape } from '@/lib/rooms.ts';
import { BATH, OWN, SINK } from '@/lib/share.ts';
import type { Pick } from '@/lib/start.ts';

const wide = (r: { min: number; max: number }) => [{ key: 'w' as const, label: '가로', ...r }, { key: 'h' as const, label: '세로', ...r }];

/** 계약 기록으로 어림한 집의 모양을 고르거나, 줄자로 잰 크기를 방마다 넣는다. m2: 지금 보는 집의 전용면적 */
export function RoomSize({ data, pick, m2, onShape, onOwn }: { data: PlannerData; pick: Pick; m2: number; onShape: (s: Shape) => void; onOwn: (o: Dims | null) => void }) {
  const { own, kind, split } = pick, many = kind > 1, parted = many || split;
  return (
    <div className="size">
      <div className="shape">
        <span id="size">{parted ? '집 크기' : '방 크기'}</span>
        <div className="dt-seg" role="radiogroup" aria-labelledby="size">
          <label><input type="radio" name="size" checked={!own} onChange={() => onOwn(null)} /><span>계약 기록</span></label>
          <label><input type="radio" name="size" checked={!!own} onChange={() => onOwn(dimsOf(kind, pick.shape, m2, data.shares, split))} /><span>직접 잰 크기</span></label>
        </div>
      </div>
      {own ? (
        <>
          <ul className="things">
            {own.rooms.map((r, i) => <li key={i}><b>{many ? `방 ${i + 1}` : '방'}</b><SizeFields name={many ? `방 ${i + 1}` : '방'} value={r} fields={wide(OWN)} onChange={(v) => onOwn({ ...own, rooms: own.rooms.map((x, n) => (n === i ? v : x)) })} /></li>)}
            {parted && <li><b>{many ? '거실 겸 주방' : '주방'}</b><SizeFields name={many ? '거실 겸 주방' : '주방'} value={own.living} fields={wide(OWN)} onChange={(living) => onOwn({ ...own, living })} /></li>}
            <li><b>화장실</b><SizeFields name="화장실" value={own.bath} fields={wide(BATH)} onChange={(bath) => onOwn({ ...own, bath })} /></li>
            <li><b>싱크대</b><SizeFields name="싱크대" value={{ w: own.sink }} fields={[{ key: 'w', label: '가로', ...SINK }]} onChange={(v) => onOwn({ ...own, sink: v.w })} /></li>
          </ul>
          <p className="sub">벽에서 벽까지 잰 길이를 넣어 주세요.</p>
        </>
      ) : (
        <div className="shape">
          <span id="shape">{parted ? '집 모양' : '방 모양'}</span>
          <div className="plans" role="radiogroup" aria-labelledby="shape">
            {(Object.keys(SHAPES) as Shape[]).filter((s) => !parted || s !== 'ell').map((s) => <label key={s}><input type="radio" name="shape" checked={pick.shape === s || (parted && s === 'box' && pick.shape === 'ell')} onChange={() => onShape(s)} /><ShapePlan shape={s} /><span>{SHAPES[s]}</span></label>)}
          </div>
        </div>
      )}
    </div>
  );
}
/** 방 종류를 바꿀 때 직접 잰 집의 처음 크기(전용면적 ㎡) */
export const FIRST_M2 = { 1: 20, 2: 40, 3: 60 } as const;
export const KIND_LIST = [[1, false], [1, true], [2, false], [3, false]] as const;
