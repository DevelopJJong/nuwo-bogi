'use client';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { isSplit, rectOf, roomsOf, spaceOf, tagsOf, type Home, type SpaceId } from '@/lib/home.ts';
import type { Opened } from '@/lib/doors.ts';
import type { Aircon, AirconSize } from '@/lib/aircon.ts';
import type { Window } from '@/lib/windows.ts';
import type { Issue } from '@/lib/judge.ts';
import type { Item, Placed, Rect } from '@/lib/layout.ts';
import type { Shot, Stand } from '@/three/scene.ts';
import { Alone, Drawing, PAD } from './Drawing.tsx';
import { Room3D } from './Room3D.tsx';
import { Icon } from './icons.tsx';
import { sayPlan } from '@/lib/words.ts';

type Props = {
  name: string; // 어떤 방인지. 그림 설명에 쓴다
  /** air: 벽에 단 에어컨 */
  home: Home; air: (Aircon & AirconSize) | null; wins: Window[]; placed: Placed[]; outside: string[]; items: Item[]; issues: Issue[]; zones: Record<string, Rect[]>;
  label: (id: string) => string; selected: string | null; lie: { tall: number; on: 'bed' } | { tall: number; on: Rect } | null;
  onSelect: (id: string | null) => void; onMove: (id: string, x: number, y: number) => void; onTurn: (id: string) => void; onRemove: (id: string) => void; onBring: (id: string) => void; busy: boolean; /** tools: 그림 바로 아래 단추. result: 다 들어갔는지. after: 바꿔 볼 제품. children: 크기와 출처 */
  tools: ReactNode; result: ReactNode; children: ReactNode; after?: ReactNode;
  /** 그림 위에 펼친 옵션이나 가구 추가 칸. 닫혀 있으면 null */
  panel: ReactNode; opened: 'add' | 'options' | null; onPanel: (id: 'add' | 'options') => void;
  doors: Record<string, Opened[]>; // 열어 둔 문
  /** solid: 3D로 볼 때 쓰는 높이와 받을 곳. first는 처음 열 때의 체험 방법 */
  solid: { first: Stand; ceiling: number; mattress: number; sink: number; shot: RefObject<(() => Shot) | null>; openable: string[]; tall: number; onDoor: (id: string) => void } | null; onMode: (to3d: boolean) => void;
};
const STEP: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** 겹친 부분과 벽을 넘은 살림만 빨갛게 */
function badRects(home: Home, placed: Placed[], issues: Issue[]): Rect[] {
  const at = (id: string) => rectOf(home, placed, id) ?? { x: 0, y: 0, w: 0, h: 0 };
  return issues.flatMap((i) => {
    if (i.kind === 'wall') return [at(i.ids[0])];
    if (i.kind !== 'overlap') return [];
    const [a, b] = i.ids.map(at), x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
    return [{ x, y, w: Math.min(a.x + a.w, b.x + b.w) - x, h: Math.min(a.y + a.h, b.y + b.h) - y }];
  });
}

export function RoomPlan({ name, home, air, wins, tools, result, placed, outside, items, issues, zones, label, selected, lie, onSelect, onMove, onTurn, onRemove, onBring, busy, children, after, solid, onMode, doors, panel, opened, onPanel }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; px: number; py: number; x: number; y: number; scale: number } | null>(null);
  // 방 밖에서 들여온 살림으로 초점을 옮겨 키보드로 바로 움직일 수 있게 한다
  const brought = useRef<string | null>(null);
  useEffect(() => {
    if (!brought.current) return;
    box.current?.querySelector<HTMLElement>(`.piece-${brought.current}`)?.focus({ preventScroll: true });
    brought.current = null;
  }, [placed]);
  // 방이 여럿이면 한 방씩 크게 볼 수 있다
  const [focus, setFocus] = useState<SpaceId | null>(null), many = roomsOf(home).length > 1, one = many ? home.spaces.find((s) => s.id === focus) : undefined;
  // 곧장 누울 때는 침대가 보이게 집 전체로 돌아간다
  const lying = solid?.first === 'lie';
  useEffect(() => { if (lying) setFocus(null); }, [lying]);
  const part = one ? { x: one.x, y: one.y, w: one.room.w, h: one.room.h } : { x: 0, y: 0, w: home.w, h: home.h };
  const W = part.w + PAD * 2, H = part.h + PAD * 2, shown = one ? placed.filter((p) => spaceOf(home, p.rect) === one) : placed;
  const put = (id: string, x: number, y: number) => {
    const p = placed.find((o) => o.id === id);
    if (!one || !p) return onMove(id, x, y);
    onMove(id, Math.min(Math.max(x, one.x), one.x + Math.max(one.room.w - p.rect.w, 0)), Math.min(Math.max(y, one.y), one.y + Math.max(one.room.h - p.rect.h, 0)));
  };
  const pct = (n: number, of: number) => `${(n / of) * 100}%`;

  const down = (e: PointerEvent<HTMLButtonElement>, p: Placed) => {
    // 손가락으로는 한 번 눌러 고른 뒤에 끌 수 있다. 화면을 넘기려다 살림이 움직이지 않게 한다.
    if (e.button !== 0 || (e.pointerType !== 'mouse' && selected !== p.id)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: p.id, px: e.clientX, py: e.clientY, x: p.rect.x, y: p.rect.y, scale: W / box.current!.getBoundingClientRect().width };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.px) * d.scale, dy = (e.clientY - d.py) * d.scale;
    if (Math.abs(dx) + Math.abs(dy) < 3) return;
    if (selected !== d.id) onSelect(d.id);
    put(d.id, d.x + dx, d.y + dy);
  };
  const key = (e: KeyboardEvent, p: Placed) => {
    const s = STEP[e.key];
    if (s) { const n = e.shiftKey ? 1 : 5, [x, y] = s; onSelect(p.id); put(p.id, p.rect.x + x * n, p.rect.y + y * n); }
    else if (e.key === 'r' || e.key === 'R' || e.key === 'ㄱ') { onSelect(p.id); onTurn(p.id); }
    else if (e.key === 'Delete' || e.key === 'Backspace') onRemove(p.id);
    else if (e.key === 'Escape') onSelect(null);
    else return;
    e.preventDefault();
  };
  const text = (id: string) => label(id) === '세탁건조기' ? <>세탁<wbr />건조기</> : label(id);
  // 휴대폰에서 집 전체를 볼 때 이름표가 살림보다 커지는 것은 그림만 보인다. 누르면 아래에 이름이 나온다.
  const tiny = (r: Rect) => many && !one && Math.min(r.w, r.h * 2) / W < 0.1;
  const bad = badRects(home, placed, issues), title = one ? `${one.name} 바닥 그림` : many ? '집 바닥 그림' : '방 바닥 그림';
  return (<div className={busy ? 'stage stage-busy' : 'stage'} style={{ '--ratio': solid ? 1.12 : W / H } as CSSProperties}>
    <div className="views"><div className="modes" role="radiogroup" aria-label="보는 방법">
      {[false, true].map((x) => <label key={String(x)}><input type="radio" name="mode" checked={!!solid === x} onChange={() => onMode(x)} /><span>{x ? '3D로 체험하기' : '위에서 놓기'}</span></label>)}
    </div>
      <div className="to-add">{([['options', '옵션', ''], ['add', '가구 추가', '하기']] as const).map(([id, name, rest]) => { const on = opened === id && !!panel;
        return <button key={id} type="button" className="dt-btn dt-btn--weak" aria-label={id === 'options' ? '방에 있는 옵션 고르기' : name + rest} aria-expanded={on} aria-controls="adder" onClick={() => onPanel(id)}><Icon name={on ? 'less' : id === 'add' ? 'add' : 'check'} /><span>{name}<span className="wide">{rest}</span></span></button>; })}</div>
    </div>
    {panel}
    {many && <div className="dt-seg focus" role="radiogroup" aria-label="크게 볼 곳">
      {[null, ...home.spaces].map((s) => <label key={s?.id ?? 'all'}><input type="radio" name="focus" checked={(one?.id ?? null) === (s?.id ?? null)} onChange={() => setFocus(s?.id ?? null)} /><span>{!s ? '전체' : s.name === '거실 겸 주방' ? '거실' : s.name}</span></label>)}
    </div>}
    {solid ? <Room3D first={solid.first} air={air} wins={wins} home={home} part={part} placed={placed} items={items} bad={bad} lie={lie} doors={doors} openable={solid.openable} tall={solid.tall} ceiling={solid.ceiling} mattress={solid.mattress} sink={solid.sink} shot={solid.shot}
      label={label} title={many ? '집 3D 그림' : '방 3D 그림'} onDoor={solid.onDoor} />
    : <><p id="how-to-move" className="solid-how">살림을 눌러 옮겨 보고, 3D로 들어가 보세요.</p><div className="plan" ref={box} style={{ aspectRatio: `${W} / ${H}` }} role="group" aria-label={title}>
      <Drawing home={home} air={air} wins={wins} part={part} placed={shown} items={items} zones={zones} lie={lie} bad={bad} doors={doors} say={sayPlan(name, shown.map((p) => label(p.id)), outside.map(label))}
        blocked={issues.filter((i) => i.kind === 'front' || i.kind === 'side').map((i) => i.ids[0])} />
      {!one && tagsOf(home, placed).map((t) => <span key={t.id} className={`tag tag-${t.id}`} style={{ left: pct(t.x + PAD, W), top: pct(t.y + PAD, H) }}>{t.name}</span>)}
      {shown.map((p) => (
        <button key={p.id} type="button" className={`piece piece-${p.id}${tiny(p.rect) ? ' piece-tiny' : ''}`} data-turn={p.turn} aria-pressed={selected === p.id} aria-describedby="how-to-move"
          style={{ left: pct(p.rect.x - part.x + PAD, W), top: pct(p.rect.y - part.y + PAD, H), width: pct(p.rect.w, W), height: pct(p.rect.h, H) }}
          onClick={() => onSelect(p.id)} onKeyDown={(e) => key(e, p)}
          onPointerDown={(e) => down(e, p)} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
          <span>{text(p.id)}</span>
        </button>
      ))}
    </div></>}
    {tools}
    {result}
    {!solid && outside.length > 0 && (
      <div className="outside">
        <p className="sub">{many ? `집 밖에 남았어요. 누르면 ${isSplit(home) ? '주방' : '거실'}에 놓아요.` : '방 밖에 남았어요. 누르면 방 가운데에 놓아요.'}</p>
        <div>{outside.map((id) => { const it = items.find((i) => i.id === id); return it && (
          <button key={id} type="button" aria-label={`${label(id)} 방에 놓기`} style={{ width: pct(it.w, home.w + PAD * 2) }} onClick={() => { brought.current = id; onBring(id); }}><Alone it={it} /><span>{text(id)}</span></button>); })}</div>
      </div>
    )}
    {!solid && after}
    <div className="more-info">{children}</div>
  </div>);
}
