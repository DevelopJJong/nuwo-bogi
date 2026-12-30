'use client';
import { Icon } from './icons.tsx';
import { SizeFields, type Field } from './SizeFields.tsx';
import type { PlannerData } from '@/lib/data.ts';
import { wallSpot, type Home } from '@/lib/home.ts';
import { body, type Placed } from '@/lib/layout.ts';
import { FRONT, MAX_FIXED, THING } from '@/lib/share.ts';
import type { FixKind, Mine, Pick } from '@/lib/start.ts';

export const THING_FIELDS: Field<'w' | 'd' | 'h' | 'front'>[] = [{ key: 'w', label: '가로', ...THING }, { key: 'd', label: '깊이', ...THING }, { key: 'h', label: '높이', ...THING }, { key: 'front', label: '앞에 비울 자리', ...FRONT }];
export const nextId = (head: string, list: { id: string }[]) => { let n = 1; while (list.some((x) => x.id === head + n)) n++; return head + n; };

/** 붙박이장, 방 안 싱크대, 기둥처럼 원래 있는 것. 계약 기록에 나오지 않아 직접 넣는다. */
export function Fixtures({ data, pick, home, label, onPick }: { data: PlannerData; pick: Pick; home: Home; label: (id: string) => string; onPick: (p: Pick) => void }) {
  const add = (kind: FixKind) => {
    const { w, d, h, front } = data.fixtures[kind], id = nextId('fix', pick.fixed), it = { id, w, d, h, front };
    const others: Placed[] = pick.fixed.map((f) => ({ id: f.id, turn: f.turn, zones: [], rect: body(f, f.x, f.y, f.turn) }));
    // 붙박이장이 있으면 옷장은 사지 않아도 된다
    const off = kind === 'closet' && !pick.off.includes('wardrobe') ? [...pick.off, 'wardrobe'] : pick.off;
    onPick({ ...pick, off, fixed: [...pick.fixed, { ...it, kind, ...wallSpot(home, it, others) }] });
  };
  const size = (id: string, m: Mine) => onPick({ ...pick, fixed: pick.fixed.map((f) => (f.id === id ? { ...f, ...m } : f)) });
  const closet = pick.fixed.some((f) => f.kind === 'closet');
  return (
    <div className="fixtures">
      <b id="fixtures">방에 원래 있는 것</b>
      <div className="chips" role="group" aria-labelledby="fixtures">
        {(Object.keys(data.fixtures) as FixKind[]).map((k) => <button key={k} type="button" className="dt-chip dt-chip--l" disabled={pick.fixed.length >= MAX_FIXED} onClick={() => add(k)}><Icon name="add" />{data.fixtures[k].label}</button>)}
      </div>
      {pick.fixed.length > 0 ? (
        <>
          <ul className="things">
            {pick.fixed.map((f) => (
              <li key={f.id}>
                <div className="thing"><b>{label(f.id)}</b><button type="button" className="dt-btn dt-btn--ghost dt-btn--s" aria-label={`${label(f.id)} 지우기`} onClick={() => onPick({ ...pick, fixed: pick.fixed.filter((x) => x.id !== f.id) })}>지우기</button></div>
                <SizeFields name={label(f.id)} value={{ w: f.w, d: f.d, h: f.h ?? data.fixtures[f.kind].h, front: f.front }} fields={THING_FIELDS} onChange={(m) => size(f.id, m)} />
                {f.kind === 'closet' && <div className="dt-seg" role="radiogroup" aria-label={`${label(f.id)} 문`}>
                  {[false, true].map((x) => <label key={String(x)}><input type="radio" name={`door-${f.id}`} checked={!!f.swing === x} onChange={() => onPick({ ...pick, fixed: pick.fixed.map((o) => (o.id === f.id ? { ...o, swing: x } : o)) })} /><span>{x ? '여닫이문' : '미닫이문'}</span></label>)}
                </div>}
              </li>
            ))}
          </ul>
          <p className="sub">그림에서 눌러 실제 자리로 끌어 주세요. 다시 놓기를 해도 그 자리에 있어요.{closet && pick.off.includes('wardrobe') && ' 붙박이장이 있어서 옷장은 뺐어요. 가구 메뉴에서 다시 켤 수 있어요.'}</p>
        </>
      ) : <p className="sub">계약 기록에는 붙박이장이 있는지 나오지 않아요. 있으면 넣어 주세요. 그 자리를 피해서 놓아요.</p>}
    </div>
  );
}
