'use client';
import { useEffect, useState } from 'react';
import { floorArea, isSplit, kindName, kindOf, solveHome } from '@/lib/home.ts';
import type { Item } from '@/lib/layout.ts';
import { savedRooms, type SavedRoom } from '@/lib/saved.ts';
import type { Solved } from '@/lib/solve.ts';
import { keyOf, type Fix, type View } from '@/lib/start.ts';
import { josa, list, manwon, sayPlan } from '@/lib/words.ts';
import { Area } from './Area.tsx';
import { Drawing, PAD } from './Drawing.tsx';

/** 담아 둔 방마다 지금 고른 살림을 놓아 본다. 보고 있는 방의 결과(known)는 다시 계산하지 않는다. */
function useResults(rooms: SavedRoom[], sets: Item[][], known: View | null) {
  const [got, setGot] = useState<Record<string, Solved>>({});
  const keys = rooms.map((r, i) => keyOf(r.home, sets[i])), of = (k: string): Solved | undefined => got[k] ?? (known?.key === k ? known : undefined);
  const need = rooms.map((r, i) => ({ key: keys[i], home: r.home, items: sets[i] })).filter((n) => !of(n.key));
  const todo = need.map((n) => n.key).join('|');
  useEffect(() => {
    if (!todo) return;
    const put = (key: string, solved: Solved) => setGot((g) => ({ ...g, [key]: solved }));
    const here = () => need.forEach((n) => put(n.key, solveHome(n.home, n.items)));
    let w: Worker | null = null;
    try {
      w = new Worker(new URL('../lib/place.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (e: MessageEvent<{ key: string; solved: Solved }>) => put(e.data.key, e.data.solved);
      w.onerror = here;
      need.forEach((n) => w!.postMessage(n));
    } catch { here(); }
    return () => w?.terminate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todo]);
  return keys.map(of);
}

/** itemsWith: 지금 고른 살림에 그 집의 붙박이를 더한 것 */
type Props = { rooms: SavedRoom[]; itemsWith: (r: Pick<SavedRoom, 'fixed' | 'built' | 'have' | 'mine' | 'ac'>) => Item[]; known: View | null; now: string | null; label: (id: string) => string; onOpen: (r: SavedRoom) => void };
export function Rooms({ rooms, itemsWith, known, now, label, onOpen }: Props) {
  const sets = rooms.map((r) => itemsWith(r)), results = useResults(rooms, sets, known);
  if (!rooms.length) return null;
  const widest = Math.max(...rooms.map((r) => r.home.w)) + PAD * 2, n = itemsWith({ fixed: [] }).length;
  const full = results.filter((r) => r && !r.left.length).length, done = results.every(Boolean);
  const change = (id: string, name: string) => savedRooms.write(rooms.map((r) => (r.id === id ? { ...r, name } : r)));
  return (
    <section className="block" aria-labelledby="rooms">
      <h2 id="rooms">담아 둔 방 비교</h2>
      <p className="lead" role="status">{rooms.length < 2 ? '다른 방도 담으면 나란히 볼 수 있어요.'
        : !n ? '방에 놓을 살림을 켜면 비교할 수 있어요.'
        : !done ? '방마다 살림을 놓아 보고 있어요.'
        : full === rooms.length ? `${rooms.length}곳 모두 지금 고른 살림이 다 들어가요.`
        : full ? `${rooms.length}곳 중 ${full}곳에 지금 고른 살림이 다 들어가요.` : `지금 고른 살림이 다 들어가는 방은 못 찾았어요.`} {rooms.length > 1 && '그림은 모두 같은 비율이에요.'}</p>
      <ul className="rooms">
        {rooms.map((r, i) => {
          const s = results[i], mine = sets[i].filter((x) => !x.pin).length, used = s ? s.placed.reduce((a, p) => a + p.rect.w * p.rect.h, 0) / 1e4 : 0, { home } = r, main = home.spaces[0].room, kind = kindOf(home), split = isSplit(home), called = kindName(kind, split);
          return (
            <li key={r.id}>
              <div className="mini"><div style={{ width: `${((home.w + PAD * 2) / widest) * 100}%`, aspectRatio: `${home.w + PAD * 2} / ${home.h + PAD * 2}` }}>
                <Drawing home={home} placed={s?.placed ?? []} items={sets[i]} zones={{}} bad={[]} blocked={[]} lie={null} say={s && sayPlan(r.name, s.placed.map((p) => label(p.id)), s.left.map(label))} />
              </div></div>
              <input value={r.name} maxLength={20} aria-label={`${i + 1}번째 방 이름`} onChange={(e) => change(r.id, e.target.value)} />
              <p><b>{!s ? '놓아 보는 중' : !s.left.length ? `${mine}개 다 들어가요` : `${mine}개 중 ${mine - s.left.length}개`}</b></p>
              <p className="sub">{s && s.left.length > 0 && `${josa(list(s.left.map(label)), '이/가')} 남아요`}</p>
              <p className="sub num">{kind === 1 && !split ? `방 ${(main.w / 100).toFixed(1)}m x ${(main.h / 100).toFixed(1)}m` : split ? '방과 주방' : `방 ${kind}개와 거실`}{s && <><br />남는 바닥 <Area v={Math.max(0, Math.round((floorArea(home) - used) * 10) / 10)} /></>}</p>
              <p className="sub">{r.from ? `${called} 계약 기록, ${manwon(r.from.deposit)}에 ${manwon(r.from.monthly)}` : `직접 잰 ${called}`}</p>
              <div className="room-keys">
                <button type="button" className="dt-btn dt-btn--weak" disabled={now === r.id} onClick={() => onOpen(r)}>{now === r.id ? '보는 중' : '이 방 보기'}</button>
                <button type="button" className="dt-btn dt-btn--ghost" aria-label={`${r.name} 지우기`} onClick={() => savedRooms.write(rooms.filter((x) => x.id !== r.id))}>지우기</button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
