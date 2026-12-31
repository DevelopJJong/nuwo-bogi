'use client';
import { useId } from 'react';
import { Icon } from './icons.tsx';
import { SizeFields, type Field } from './SizeFields.tsx';
import type { PlannerData } from '@/lib/data.ts';
import { roomsOf, wallSpot, type Home } from '@/lib/home.ts';
import { body, type Placed } from '@/lib/layout.ts';
import { BALCONY, FRONT, MAX_FIXED, THING } from '@/lib/share.ts';
import { withBuilt, withHave, type FixKind, type Mine, type Pick } from '@/lib/start.ts';

export const THING_FIELDS: Field<'w' | 'd' | 'h' | 'front'>[] = [{ key: 'w', label: '가로', ...THING }, { key: 'd', label: '깊이', ...THING }, { key: 'h', label: '높이', ...THING }, { key: 'front', label: '앞에 비울 자리', ...FRONT }];
export const nextId = (head: string, list: { id: string }[]) => { let n = 1; while (list.some((x) => x.id === head + n)) n++; return head + n; };

const HAVE = ['fridge', 'wardrobe', 'bed', 'desk', 'tv'] as const;

/** 방에 원래 있는 옵션. 집마다 달라서 하나씩 켜고 끈다. 켠 살림은 사지 않아도 되는 것으로 보고, 크기를 재서 고친다. */
export function Options({ data, pick, home, onPick }: { data: PlannerData; pick: Pick; home: Home; onPick: (p: Pick) => void }) {
  const id = useId(); // 그림 위와 방 설정 두 곳에 나온다
  // 베란다는 방 위쪽에 붙어서 집 전체 좌표가 밀린다. 붙박이도 같이 옮긴다.
  const balcony = (deep: number) => { const gap = home.spaces[0].y - Math.min(...roomsOf(home).map((s) => s.y)), by = Math.max(0, deep - gap) - Math.max(0, pick.balcony - gap); onPick({ ...pick, balcony: deep, fixed: pick.fixed.map((f) => ({ ...f, y: Math.max(0, f.y + by) })) }); };
  const closet = pick.fixed.some((f) => f.kind === 'closet');
  const sizes = [...pick.have.map((k) => { const m = pick.mine[k]; return m && `${data.items.find((i) => i.key === k)!.label} ${m.w} x ${m.d}cm`; }), pick.balcony > 0 && `베란다 깊이 ${pick.balcony}cm`].filter(Boolean);
  const ask = (key: string, name: string, on: boolean, set: (x: boolean) => void) => <label className="dt-check option" key={key}><input type="checkbox" name={key} checked={on} onChange={() => set(!on)} /><span>{name}</span></label>;
  return (
    <div className="fixtures" role="group" aria-labelledby={id}>
      <b id={id}>방에 있는 옵션</b>
      <p className="sub">집에 원래 있는 것만 체크하세요. 체크를 풀면 새로 살 것으로 봐요.</p>
      <div className="options">
        {ask('built', '빌트인 세탁기', pick.built, (x) => onPick(withBuilt(pick, x)))}
        {ask('ac', '벽걸이 에어컨', pick.ac, (ac) => onPick({ ...pick, ac }))}
        {closet && ask('closet', '붙박이장', closet, (x) => onPick(x ? addFixed(data, pick, home, 'closet') : { ...pick, fixed: pick.fixed.filter((f) => f.kind !== 'closet'), off: pick.off.filter((k) => k !== 'wardrobe') }))}
        {HAVE.map((k) => ask(k, data.items.find((i) => i.key === k)!.label, pick.have.includes(k), (x) => onPick(withHave(pick, x ? [...pick.have, k] : pick.have.filter((h) => h !== k), data))))}
        {ask('balcony', '베란다', pick.balcony > 0, (x) => balcony(x ? data.balcony.deep : 0))}
      </div>
      {sizes.length > 0 && <details className="fold"><summary>크기 고치기<span className="sub num">{sizes.join(', ')}</span></summary><div className="fixtures">
      <p className="sub">AI가 추천한 제품 크기 등으로 어림했어요. 방에 있는 것을 재서 고쳐 주세요.</p>
      {pick.have.length > 0 && <ul className="things">{pick.have.map((k) => { const name = data.items.find((i) => i.key === k)!.label, m = pick.mine[k]; return m && (
        <li key={k}><b>방에 있는 {name}</b><SizeFields name={name} value={{ ...m, h: m.h ?? data.plainHeight }} fields={THING_FIELDS} onChange={(v) => onPick({ ...pick, mine: { ...pick.mine, [k]: v } })} /></li>); })}
      </ul>}
      {pick.balcony > 0 && <SizeFields name="베란다" value={{ deep: pick.balcony }} fields={[{ key: 'deep', label: '베란다 깊이', ...BALCONY }]} onChange={(v) => balcony(v.deep)} />}
      </div></details>}
    </div>
  );
}

/** 붙박이를 빈 벽에 넣는다. */
function addFixed(data: PlannerData, pick: Pick, home: Home, kind: FixKind): Pick {
  const { w, d, h, front } = data.fixtures[kind], id = nextId('fix', pick.fixed), it = { id, w, d, h, front };
  const others: Placed[] = pick.fixed.map((f) => ({ id: f.id, turn: f.turn, zones: [], rect: body(f, f.x, f.y, f.turn) }));
  // 붙박이장이 있으면 옷장은 사지 않아도 된다
  const off = kind === 'closet' && !pick.off.includes('wardrobe') ? [...pick.off, 'wardrobe'] : pick.off, base = kind === 'closet' ? withHave(pick, pick.have.filter((k) => k !== 'wardrobe'), data) : pick;
  return { ...base, off, fixed: [...pick.fixed, { ...it, kind, ...wallSpot(home, it, others) }] };
}

/** 붙박이장, 방 안 싱크대, 기둥처럼 원래 있는 것. 계약 기록에 나오지 않아 직접 넣는다. */
export function Fixtures({ data, pick, home, label, onPick }: { data: PlannerData; pick: Pick; home: Home; label: (id: string) => string; onPick: (p: Pick) => void }) {
  const size = (id: string, m: Mine) => onPick({ ...pick, fixed: pick.fixed.map((f) => (f.id === id ? { ...f, ...m } : f)) });
  const closet = pick.fixed.some((f) => f.kind === 'closet');
  return (
    <div className="fixtures">
      <b id="fixtures">붙박이와 못 쓰는 자리</b>
      <div className="chips" role="group" aria-labelledby="fixtures">
        {(Object.keys(data.fixtures) as FixKind[]).map((k) => <button key={k} type="button" className="dt-chip dt-chip--l" disabled={pick.fixed.length >= MAX_FIXED} onClick={() => onPick(addFixed(data, pick, home, k))}><Icon name="add" />{data.fixtures[k].label}</button>)}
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
          <p className="sub">그림에서 실제 자리로 끌어다 놓으세요.{closet && pick.off.includes('wardrobe') && ' 살 것에서 옷장은 뺐어요.'}</p>
        </>
      ) : null}
    </div>
  );
}
