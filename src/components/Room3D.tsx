'use client';
import { useEffect, useRef, useState, type RefObject } from 'react';
import type { RoomScene, Shot, Shown, Stand } from '@/three/scene.ts';
import { Icon } from './icons.tsx';

type Props = Shown & { label: (id: string) => string; title: string; shot: RefObject<(() => Shot) | null>; onDoor: (id: string) => void };
type Key = [Parameters<typeof Icon>[0]['name'], string, (s: RoomScene) => void];

const LOOK: Record<Stand, { name: string; how: string }> = {
  out: { name: '밖에서 보기', how: '옆으로 밀면 집이 돌아가요. 옷장이나 냉장고를 누르면 문이 열려요. 휠을 굴리거나 두 손가락으로 벌리면 커져요.' },
  walk: { name: '들어가 보기', how: '바닥을 누르면 그 자리까지 걸어가요. 밀면 둘러보고, 옷장이나 냉장고를 누르면 문이 열려요.' },
  lie: { name: '누워 보기', how: '침대에 누웠을 때 보이는 모습이에요. 밀면 천장과 옆을 둘러볼 수 있어요.' },
};
const SIZE: Key[] = [['add', '크게 보기', (s) => s.scale(1.25)], ['less', '작게 보기', (s) => s.scale(0.8)]];
const KEYS: Record<Stand, Key[]> = {
  out: [['spin-left', '왼쪽으로 돌려 보기', (s) => s.spin(-45)], ['spin-right', '오른쪽으로 돌려 보기', (s) => s.spin(45)], ['up', '더 위에서 보기', (s) => s.lift(12)], ['down', '더 옆에서 보기', (s) => s.lift(-12)], ...SIZE],
  walk: [['spin-left', '왼쪽 보기', (s) => s.spin(-30)], ['spin-right', '오른쪽 보기', (s) => s.spin(30)], ['up', '앞으로 걷기', (s) => s.step(40)], ['down', '뒤로 걷기', (s) => s.step(-40)], ...SIZE],
  lie: [['spin-left', '왼쪽 보기', (s) => s.spin(-30)], ['spin-right', '오른쪽 보기', (s) => s.spin(30)], ['up', '위쪽 보기', (s) => s.lift(15)], ['down', '아래쪽 보기', (s) => s.lift(-15)], ...SIZE],
};

/** 놓은 집을 체험하는 3D 그림. 살림은 옮기지 않고 문만 여닫는다. 3D 부품은 이 화면을 열 때만 받는다. */
export function Room3D({ label, title, shot, onDoor, ...shown }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), scene = useRef<RoomScene | null>(null), tags = useRef(new Map<string, HTMLElement>());
  const [state, setState] = useState<'loading' | 'ready' | 'failed' | 'none'>('loading'), [again, setAgain] = useState(0);
  const [want, setWant] = useState<Stand>('out'), hasBed = shown.placed.some((p) => p.id === 'bed'), stand = want === 'lie' && !hasBed ? 'out' : want;
  const door = useRef(onDoor);
  useEffect(() => { door.current = onDoor; });

  useEffect(() => {
    const el = canvas.current!, map = tags.current;
    let gone = false, watch: ResizeObserver | null = null;
    import('@/three/scene.ts').then(({ RoomScene }) => {
      if (gone) return;
      try {
        const s = scene.current = new RoomScene(el, { tap: (id) => door.current(id), tags: () => map });
        shot.current = () => s.shot();
        watch = new ResizeObserver(() => s.size(el.clientWidth, el.clientHeight)); watch.observe(el);
        setState('ready');
      } catch { setState('none'); } // 3D를 그리지 못하는 기기
    }, () => { if (!gone) setState('failed'); });
    return () => { gone = true; watch?.disconnect(); scene.current?.dispose(); scene.current = null; shot.current = null; };
  }, [again, shot]);
  useEffect(() => { if (state === 'ready') scene.current?.show(shown); });
  const { tall } = shown, { x, y } = shown.part;
  useEffect(() => { if (state === 'ready') scene.current?.enter(stand); }, [state, stand, tall, x, y]);

  return (
    <div className="solid">
      <div className="dt-seg stands" role="radiogroup" aria-label="체험하는 방법">
        {(Object.keys(LOOK) as Stand[]).map((s) => <label key={s}><input type="radio" name="stand" checked={stand === s} disabled={state !== 'ready' || (s === 'lie' && !hasBed)} onChange={() => setWant(s)} /><span>{LOOK[s].name}</span></label>)}
      </div>
      <div className="solid-view" role="group" aria-label={title}>
        <canvas key={again} ref={canvas} role="img" aria-label={`${title}. ${shown.placed.map((p) => label(p.id)).join(', ')}`} />
        {/* 그림에서 문을 누르지 못하는 키보드와 화면 낭독기용. 초점이 갔을 때만 보인다 */}
        {state === 'ready' && shown.placed.filter((p) => shown.openable.includes(p.id)).map((p) => {
          const open = !!shown.doors[p.id];
          return <button key={p.id} type="button" className="name" aria-expanded={open} ref={(el) => { if (el) tags.current.set(p.id, el); else tags.current.delete(p.id); }} onClick={() => onDoor(p.id)}>{label(p.id)} 문 {open ? '닫기' : '열기'}</button>;
        })}
        {state !== 'ready' && <div className="solid-say" role="status">
          {state === 'loading' ? <p>3D 그림을 여는 중이에요.</p> : state === 'none' ? <p>이 기기에서는 3D 그림을 열지 못했어요. 위에서 본 그림은 그대로 쓸 수 있어요.</p>
            : <><p>3D 그림을 받아 오지 못했어요. 인터넷 연결을 확인해 주세요.</p><button type="button" className="dt-btn dt-btn--weak" onClick={() => { setState('loading'); setAgain(again + 1); }}>다시 열기</button></>}
        </div>}
      </div>
      <div className="keys solid-keys" role="group" aria-label={stand === 'out' ? '보는 방향' : '움직이기'}>
        {KEYS[stand].map(([i, t, f]) =>
          <button key={t} type="button" className="dt-btn dt-btn--weak dt-btn--icon" aria-label={t} title={t} disabled={state !== 'ready'} onClick={() => { if (scene.current) f(scene.current); }}><Icon name={i} /></button>)}
      </div>
      <p className="sub">{LOOK[stand].how}</p>
    </div>
  );
}
