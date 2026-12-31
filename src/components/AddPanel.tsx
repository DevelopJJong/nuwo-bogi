'use client';
import type { PlannerData } from '@/lib/data.ts';
import type { Pick } from '@/lib/start.ts';

/** 바닥 그림 바로 위에서 가구를 넣고 뺀다. 제품과 크기를 고치는 일은 가구 칸에서 한다. */
export function AddPanel({ data, pick, onPick, onOwn, onClose }: { data: PlannerData; pick: Pick; onPick: (p: Pick) => void; onOwn: () => void; onClose: () => void }) {
  const chip = (key: string, name: string, on: boolean, next: Pick) => <button key={key} type="button" className="dt-chip dt-chip--l" aria-pressed={on} onClick={() => onPick(next)}>{name}</button>;
  const flip = (list: string[], key: string) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);
  return (
    <div className="adder" id="adder" role="group" aria-label="가구 추가하기">
      <p>누르면 방에 놓고, 다시 누르면 빼요.</p>
      <div className="chips">
        {data.items.map((i) => chip(i.key, i.label, !pick.off.includes(i.key), { ...pick, ...(i.key === 'washer' && pick.off.includes(i.key) ? { built: false } : {}), off: flip(pick.off, i.key), have: pick.have.filter((k) => k !== i.key) }))}
        {data.extras.map((e) => chip(e.key, e.label, pick.extras.includes(e.key), { ...pick, extras: flip(pick.extras, e.key), mine: Object.fromEntries(Object.entries(pick.mine).filter(([k]) => k !== e.key)) }))}
      </div>
      <div className="adder-end">
        <button type="button" className="dt-btn dt-btn--weak" onClick={onOwn}>내 가구 크기 넣기</button>
        <button type="button" className="dt-btn dt-btn--ghost" onClick={onClose}>닫기</button>
      </div>
    </div>
  );
}
