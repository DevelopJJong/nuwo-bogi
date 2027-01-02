'use client';
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import type { RoomScene, Shot, Shown, Stand } from '@/three/scene.ts';
import room from '@/images/room.webp';
import { logOf, SAY, WAIT, webglText, whyOf, type Why } from '@/lib/open3d.ts';
import { follow } from '@/lib/tilt.ts';
import { inPart } from '@/lib/walls.ts';
import { Icon } from './icons.tsx';

/** first: 처음 열 때의 체험 방법 */
type Props = Shown & { first: Stand; label: (id: string) => string; title: string; shot: RefObject<(() => Shot) | null>; onDoor: (id: string) => void };
type Key = [Parameters<typeof Icon>[0]['name'], string, (s: RoomScene) => void];

const LOOK: Record<Stand, { name: string; how: string }> = {
  out: { name: '밖에서 보기', how: '옷장이나 냉장고를 누르면 문이 열려요. 들어가 보기를 고르면 바닥을 눌러 걸어 다닐 수 있어요.' },
  walk: { name: '들어가 보기', how: '바닥을 누르면 거기까지 걸어가요.' },
  lie: { name: '누워 보기', how: '밀면 천장과 옆을 둘러볼 수 있어요.' },
};
const SIZE: Key[] = [['add', '크게 보기', (s) => s.scale(1.25)], ['less', '작게 보기', (s) => s.scale(0.8)]];
const KEYS: Record<Stand, Key[]> = {
  out: [['spin-left', '왼쪽으로 돌려 보기', (s) => s.spin(-45)], ['spin-right', '오른쪽으로 돌려 보기', (s) => s.spin(45)], ['up', '더 위에서 보기', (s) => s.lift(12)], ['down', '더 옆에서 보기', (s) => s.lift(-12)], ...SIZE],
  walk: [['spin-left', '왼쪽 보기', (s) => s.spin(-30)], ['spin-right', '오른쪽 보기', (s) => s.spin(30)], ['up', '앞으로 걷기', (s) => s.step(40)], ['down', '뒤로 걷기', (s) => s.step(-40)], ...SIZE],
  lie: [['spin-left', '왼쪽 보기', (s) => s.spin(-30)], ['spin-right', '오른쪽 보기', (s) => s.spin(30)], ['up', '위쪽 보기', (s) => s.lift(15)], ['down', '아래쪽 보기', (s) => s.lift(-15)], ...SIZE],
};

const MOVES = [['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD'], ['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS'], ['Equal', 'NumpadAdd'], ['Minus', 'NumpadSubtract']];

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
  const canvas = useRef<HTMLCanvasElement>(null), scene = useRef<RoomScene | null>(null), was = useRef<HTMLDivElement>(null), spot = useRef(''), tags = useRef(new Map<string, HTMLElement>()), box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed' | Why>('loading');
  /** n: 다시 연 횟수. light: 한 번 실패해서 가벼운 설정으로 여는 중. cut: 쓰는 중에 끊겼는지, 기다려도 안 돌아왔는지 */
  const [turn, setTurn] = useState({ n: 0, light: false }), [cut, setCut] = useState<'cut' | 'gone' | null>(null), [hand] = useState(() => typeof window !== 'undefined' && matchMedia('(pointer: coarse)').matches);
  const live = state === 'ready' && !cut, off = state === 'webgl' || state === 'broken';
  const [want, setWant] = useState<Stand>(first), hasBed = shown.placed.some((p) => p.id === 'bed'), stand = want === 'lie' && !hasBed ? 'out' : want;
  // 화면 가득 보기. 그럴 수 없는 브라우저(아이폰)에서는 단추를 보이지 않는다.
  const [full, setFull] = useState(false), [canFull] = useState(() => typeof document !== 'undefined' && document.fullscreenEnabled);
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement && document.fullscreenElement === box.current);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  /** 컴퓨터에서는 방향키나 WASD로도 움직인다. 순서는 KEYS와 같다. */
  const press = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const i = MOVES.findIndex((m) => m.includes(e.code));
    if (i < 0 || e.ctrlKey || e.metaKey || e.altKey || !scene.current) return;
    e.preventDefault(); KEYS[stand][i][2](scene.current);
  };
  const door = useRef(onDoor);
  useEffect(() => { door.current = onDoor; });

  useEffect(() => {
    const el = canvas.current!, map = tags.current;
    let gone = false, watch: ResizeObserver | null = null;
    let wait: ReturnType<typeof setTimeout> | undefined;
    const close = () => { clearTimeout(wait); watch?.disconnect(); scene.current?.dispose(); scene.current = null; shot.current = null; };
    // 처음 실패하면 캔버스를 새로 만들어 가벼운 설정으로 한 번 더 해 보고, 그래도 안 되면 까닭에 맞는 안내를 보여 준다
    const fail = (e: unknown) => {
      if (gone) return;
      gone = true; console[whyOf(e) === 'webgl' ? 'warn' : 'error'](logOf(e, turn.light), e); close(); setCut(null);
      if (turn.light) setState(whyOf(e)); else { setState('loading'); setTurn({ n: turn.n, light: true }); }
    };
    // 끊긴 동안에는 빈 그림이 저장되지 않게 그림 저장을 비워 둔다
    const keep = () => { shot.current = () => scene.current!.shot(); };
    const onCut = (lost: boolean) => {
      clearTimeout(wait); setCut(lost ? 'cut' : null); if (lost) shot.current = null; else keep(); console.warn(`[3D] ${lost ? '쓰는 중에 끊겼어요.' : '돌아와서 다시 그려요.'}`);
      if (lost) wait = setTimeout(() => setCut('gone'), WAIT);
    };
    import('@/three/scene.ts').then(({ RoomScene }) => {
      if (gone) return;
      try {
        spot.current = '';
        const s = scene.current = new RoomScene(el, { tap: (id) => door.current(id), tags: () => map, fail, cut: onCut }, turn.light);
        keep();
        watch = new ResizeObserver(() => s.size(el.clientWidth, el.clientHeight)); watch.observe(el);
        setState('ready');
      } catch (e) { fail(e); }
    }, (e) => { if (!gone) { console.warn('[3D] 3D 파일을 받지 못했어요.', e); setState('failed'); } });
    return () => { gone = true; close(); };
  }, [turn, shot]);
  useEffect(() => { if (state === 'ready') scene.current?.show(shown); });
  const { tall } = shown, { x, y, w, h } = shown.part;
  // 밖과 안, 방과 방 사이를 옮길 때 카메라가 벽 바깥의 빈 곳을 지나지 않게 한다. 보던 모습을 덮어 두고 새 자리에 바로 선 다음 걷는다.
  useEffect(() => {
    const s = scene.current, el = canvas.current, to = stand === 'out' ? stand : `${stand} ${x} ${y} ${w} ${h}`;
    if (state !== 'ready' || !s || !el) return;
    if (!spot.current || spot.current === to || !el.dataset.ready || matchMedia('(prefers-reduced-motion: reduce)').matches) { spot.current = to; s.enter(stand); return; }
    s.draw();
    // 그린 바로 그 순간에 옮겨 담아야 그림이 남아 있다
    const id = requestAnimationFrame((t) => {
      const image = document.createElement('canvas'); image.width = el.width; image.height = el.height;
      image.getContext('2d')?.drawImage(el, 0, 0); was.current?.replaceChildren(image);
      delete el.dataset.ready; // 이 표시가 없으면 날아가지 않고 바로 선다
      const inside = stand !== 'out' && spot.current !== 'out';
      spot.current = to; s.enter(stand);
      // 밖과 안을 오갈 때는 벽이 다 움직일 만큼 그린 뒤에 걷는다. 느린 기기에서는 그만큼 더 기다린다.
      let last = t, drawn = 0;
      const wait = (now: number) => {
        drawn += Math.min(50, now - last); last = now;
        if (drawn < (inside ? 60 : 350)) { requestAnimationFrame(wait); return; }
        image.className = 'gone'; setTimeout(() => image.remove(), 260);
      };
      requestAnimationFrame(wait);
    });
    return () => cancelAnimationFrame(id);
  }, [state, stand, tall, x, y, w, h]);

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

  // 새 판이 올라온 뒤에도 열어 둔 화면은 예전 3D 파일을 찾는다. 고른 것은 주소에 있으니 두 번째에는 화면을 새로 연다.
  const reopen = () => { if (turn.n && state === 'failed' && navigator.onLine) location.reload(); else { setState('loading'); setCut(null); setTurn({ n: turn.n + 1, light: false }); } };
  const retry = <button type="button" className="dt-btn dt-btn--weak" onClick={reopen}>{SAY.again}</button>;
  return (
    <div className="solid" ref={box}>
      {!off && <div className="stands" role="radiogroup" aria-label="체험하는 방법">
        {(Object.keys(LOOK) as Stand[]).map((s) => <label key={s}><input type="radio" name="stand" checked={stand === s} disabled={!live || (s === 'lie' && !hasBed)} onChange={() => setWant(s)} /><span>{LOOK[s].name}</span></label>)}
      </div>}
      {!off && <p className="solid-how" role="status">{stand !== 'lie' || tilt === 'off' ? <>{LOOK[stand].how}<span className="by-keys"> 그림을 누른 뒤 방향키로도 {stand === 'walk' ? '걸을' : '둘러볼'} 수 있어요.</span></> : tilt === 'on' ? '휴대폰을 움직이는 쪽이 보여요. 손으로 밀어도 돼요.' : NO_TILT[tilt]}</p>}
      <div className={`solid-view${state === 'webgl' ? ' solid-no' : ''}`} role="group" aria-label={title}>
        <canvas key={`${turn.n}${turn.light}`} ref={canvas} hidden={off} tabIndex={0} onKeyDown={press} role="img" aria-label={`${title}. ${shown.placed.map((p) => label(p.id)).join(', ')}`} />
        <div ref={was} className="solid-was" aria-hidden="true" />
        {/* 그림에서 문을 누르지 못하는 키보드와 화면 낭독기용. 초점이 갔을 때만 보인다 */}
        {state === 'ready' && shown.placed.filter((p) => shown.openable.includes(p.id) && inPart(shown.part, p)).map((p) => {
          const open = !!shown.doors[p.id];
          return <button key={p.id} type="button" className="name" onFocus={() => scene.current?.draw()} aria-expanded={open} ref={(el) => { if (el) tags.current.set(p.id, el); else tags.current.delete(p.id); }} onClick={() => onDoor(p.id)}>{label(p.id)} 문 {open ? '닫기' : '열기'}</button>;
        })}
        {!live && <div className={`solid-say${cut ? ' solid-cut' : ''}`} role="status">
          {state === 'webgl' ? <>
            <figure><img src={room.src} alt="침대, 냉장고, 책상, 옷장, TV를 놓은 원룸을 밖에서 본 3D 모습" width={1100} height={964} /><figcaption>{SAY.sample}</figcaption></figure>
            <p>{webglText(hand)} {SAY.still}</p>{retry}</>
            : state === 'broken' ? <><p>{SAY.broken} {SAY.still}</p>{retry}</>
            : state === 'failed' ? <><p>{SAY.failed}</p>{retry}</>
            : cut ? <><p>{SAY[cut]}</p>{cut === 'gone' && retry}</>
            : <p>{SAY.loading}</p>}
        </div>}
      </div>
      {!off && <div className="keys solid-keys" role="group" aria-label={stand === 'out' ? '보는 방향' : '움직이기'}>
        {KEYS[stand].map(([i, t, f]) =>
          <button key={t} type="button" className="dt-btn dt-btn--ghost dt-btn--icon" aria-label={t} title={t} disabled={!live} onClick={() => { if (scene.current) f(scene.current); }}><Icon name={i} /></button>)}
        {canFull && <button type="button" className="dt-btn dt-btn--ghost to-full" disabled={!live} onClick={() => { void (full ? document.exitFullscreen() : box.current?.requestFullscreen())?.catch(() => {}); }}><Icon name={full ? 'small' : 'full'} />{full ? '원래 크기로' : '화면 가득'}</button>}
      </div>}
      {phone && stand === 'lie' && !off && <div className="keys solid-keys">
        <button type="button" className="dt-btn dt-btn--weak" disabled={!live} onClick={() => { if (tilt === 'on') setTilt('off'); else void askTilt().then(setTilt); }}><Icon name="phone" />{tilt === 'on' ? '손으로만 둘러보기' : '휴대폰을 움직여 둘러보기'}</button>
      </div>}
    </div>
  );
}
