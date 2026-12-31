'use client';
import { useEffect, useRef, useState, type RefObject } from 'react';
import type { RoomScene, Shot, Shown, Stand } from '@/three/scene.ts';
import { follow } from '@/lib/tilt.ts';
import { inPart } from '@/lib/walls.ts';
import { Icon } from './icons.tsx';

/** first: 처음 열 때의 체험 방법 */
type Props = Shown & { first: Stand; label: (id: string) => string; title: string; shot: RefObject<(() => Shot) | null>; onDoor: (id: string) => void };
type Key = [Parameters<typeof Icon>[0]['name'], string, (s: RoomScene) => void];

const LOOK: Record<Stand, { name: string; how: string }> = {
  out: { name: '밖에서 보기', how: '옷장이나 냉장고를 눌러 문을 열어 보세요. 밀면 집이 돌아가요.' },
  walk: { name: '들어가 보기', how: '바닥을 누르면 거기까지 걸어가요. 밀면 둘러볼 수 있어요.' },
  lie: { name: '누워 보기', how: '침대에 누우면 이렇게 보여요. 밀어서 둘러보세요.' },
};
const SIZE: Key[] = [['add', '크게 보기', (s) => s.scale(1.25)], ['less', '작게 보기', (s) => s.scale(0.8)]];
const KEYS: Record<Stand, Key[]> = {
  out: [['spin-left', '왼쪽으로 돌려 보기', (s) => s.spin(-45)], ['spin-right', '오른쪽으로 돌려 보기', (s) => s.spin(45)], ['up', '더 위에서 보기', (s) => s.lift(12)], ['down', '더 옆에서 보기', (s) => s.lift(-12)], ...SIZE],
  walk: [['spin-left', '왼쪽 보기', (s) => s.spin(-30)], ['spin-right', '오른쪽 보기', (s) => s.spin(30)], ['up', '앞으로 걷기', (s) => s.step(40)], ['down', '뒤로 걷기', (s) => s.step(-40)], ...SIZE],
  lie: [['spin-left', '왼쪽 보기', (s) => s.spin(-30)], ['spin-right', '오른쪽 보기', (s) => s.spin(30)], ['up', '위쪽 보기', (s) => s.lift(15)], ['down', '아래쪽 보기', (s) => s.lift(-15)], ...SIZE],
};

/** 휴대폰을 움직인 만큼 시선을 돌리는 것을 켰는지. denied는 허락받지 못했을 때, none은 켰는데 센서 값이 오지 않을 때 */
type Tilt = 'off' | 'on' | 'denied' | 'none';
const NO_TILT = { denied: '휴대폰 움직임을 읽어도 된다는 허락을 받지 못했어요. 손으로 밀어서 둘러보세요.', none: '이 기기에서는 움직임을 읽지 못했어요. 손으로 밀어서 둘러보세요.' };
/** 아이폰은 단추를 눌렀을 때만 센서를 써도 되는지 물을 수 있다. 묻는 함수가 없는 브라우저에서는 바로 켠다. */
const askTilt = async (): Promise<Tilt> => {
  const sensor = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
  try { return !sensor.requestPermission || (await sensor.requestPermission()) === 'granted' ? 'on' : 'denied'; } catch { return 'denied'; }
};

/** 놓은 집을 체험하는 3D 그림. 살림은 옮기지 않고 문만 여닫는다. 3D 부품은 이 화면을 열 때만 받는다. */
export function Room3D({ first, label, title, shot, onDoor, ...shown }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), scene = useRef<RoomScene | null>(null), tags = useRef(new Map<string, HTMLElement>());
  const [state, setState] = useState<'loading' | 'ready' | 'failed' | 'none'>('loading'), [again, setAgain] = useState(0);
  const [want, setWant] = useState<Stand>(first), hasBed = shown.placed.some((p) => p.id === 'bed'), stand = want === 'lie' && !hasBed ? 'out' : want;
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
  const { tall } = shown, { x, y, w, h } = shown.part;
  useEffect(() => { if (state === 'ready') scene.current?.enter(stand); }, [state, stand, tall, x, y, w, h]);

  // 누워 있을 때 휴대폰을 움직이면 천장과 옆이 따라 보인다. 손으로 미는 것도 그대로 된다.
  const [tilt, setTilt] = useState<Tilt>('off'), [phone] = useState(() => typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches);
  const tilting = tilt === 'on' && stand === 'lie' && state === 'ready';
  useEffect(() => {
    if (!tilting) return;
    let read = false;
    const on = follow(({ yaw, pitch }) => { scene.current?.spin(-yaw); scene.current?.lift(pitch); }, () => window.screen.orientation?.angle ?? 0);
    const listen = (e: DeviceOrientationEvent) => { if (on(e)) read = true; };
    addEventListener('deviceorientation', listen);
    const wait = setTimeout(() => { if (!read) setTilt('none'); }, 2000);
    return () => { removeEventListener('deviceorientation', listen); clearTimeout(wait); };
  }, [tilting]);

  return (
    <div className="solid">
      <div className="dt-seg stands" role="radiogroup" aria-label="체험하는 방법">
        {(Object.keys(LOOK) as Stand[]).map((s) => <label key={s}><input type="radio" name="stand" checked={stand === s} disabled={state !== 'ready' || (s === 'lie' && !hasBed)} onChange={() => setWant(s)} /><span>{LOOK[s].name}</span></label>)}
      </div>
      <div className="solid-view" role="group" aria-label={title}>
        <canvas key={again} ref={canvas} role="img" aria-label={`${title}. ${shown.placed.map((p) => label(p.id)).join(', ')}`} />
        {/* 그림에서 문을 누르지 못하는 키보드와 화면 낭독기용. 초점이 갔을 때만 보인다 */}
        {state === 'ready' && shown.placed.filter((p) => shown.openable.includes(p.id) && inPart(shown.part, p)).map((p) => {
          const open = !!shown.doors[p.id];
          return <button key={p.id} type="button" className="name" onFocus={() => scene.current?.draw()} aria-expanded={open} ref={(el) => { if (el) tags.current.set(p.id, el); else tags.current.delete(p.id); }} onClick={() => onDoor(p.id)}>{label(p.id)} 문 {open ? '닫기' : '열기'}</button>;
        })}
        {state !== 'ready' && <div className="solid-say" role="status">
          {state === 'loading' ? <p>방을 세우고 있어요.</p> : state === 'none' ? <p>이 기기에서는 3D 그림을 열지 못했어요. 위에서 본 그림은 그대로 쓸 수 있어요.</p>
            : <><p>3D를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p><button type="button" className="dt-btn dt-btn--weak" onClick={() => { setState('loading'); setAgain(again + 1); }}>다시 열기</button></>}
        </div>}
      </div>
      {state !== 'none' && <div className="keys solid-keys" role="group" aria-label={stand === 'out' ? '보는 방향' : '움직이기'}>
        {KEYS[stand].map(([i, t, f]) =>
          <button key={t} type="button" className="dt-btn dt-btn--weak dt-btn--icon" aria-label={t} title={t} disabled={state !== 'ready'} onClick={() => { if (scene.current) f(scene.current); }}><Icon name={i} /></button>)}
      </div>}
      {phone && stand === 'lie' && <div className="keys solid-keys">
        <button type="button" className="dt-btn dt-btn--weak" disabled={state !== 'ready'} onClick={() => { if (tilt === 'on') setTilt('off'); else void askTilt().then(setTilt); }}><Icon name="phone" />{tilt === 'on' ? '손으로만 둘러보기' : '휴대폰을 움직여 둘러보기'}</button>
      </div>}
      {state !== 'none' && <p className="sub" role="status">{stand !== 'lie' || tilt === 'off' ? LOOK[stand].how : tilt === 'on' ? '휴대폰을 움직이는 쪽이 보여요. 손으로 밀어도 돼요.' : NO_TILT[tilt]}</p>}
    </div>
  );
}
