'use client';
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import type { Placed } from '@/lib/layout.ts';
import type { RoomScene, Shot, Shown } from '@/three/scene.ts';
import { Icon } from './icons.tsx';

type Props = Shown & {
  label: (id: string) => string; title: string; shot: RefObject<(() => Shot) | null>;
  onSelect: (id: string | null) => void; onMove: (id: string, x: number, y: number) => void; onKey: (e: KeyboardEvent, p: Placed) => void; onFace: (rad: number) => void;
};

/** 놓은 집을 돌려 보는 3D 그림. 3D 부품은 이 화면을 열 때만 받는다. */
export function Room3D({ label, title, shot, onSelect, onMove, onKey, onFace, ...shown }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), scene = useRef<RoomScene | null>(null), tags = useRef(new Map<string, HTMLElement>());
  const [state, setState] = useState<'loading' | 'ready' | 'failed' | 'none'>('loading'), [again, setAgain] = useState(0);
  const hooks = useRef({ onSelect, onMove, onFace });
  useEffect(() => { hooks.current = { onSelect, onMove, onFace }; });

  useEffect(() => {
    const el = canvas.current!, map = tags.current;
    let gone = false, watch: ResizeObserver | null = null;
    import('@/three/scene.ts').then(({ RoomScene }) => {
      if (gone) return;
      try {
        const s = scene.current = new RoomScene(el, { select: (id) => hooks.current.onSelect(id), move: (id, x, y) => hooks.current.onMove(id, x, y), face: (r) => hooks.current.onFace(r), tags: () => map });
        shot.current = () => s.shot();
        watch = new ResizeObserver(() => s.size(el.clientWidth, el.clientHeight)); watch.observe(el);
        setState('ready');
      } catch { setState('none'); } // 3D를 그리지 못하는 기기
    }, () => { if (!gone) setState('failed'); });
    return () => { gone = true; watch?.disconnect(); scene.current?.dispose(); scene.current = null; shot.current = null; };
  }, [again, shot]);
  useEffect(() => { if (state === 'ready') scene.current?.show(shown); });

  const act = (f: (s: RoomScene) => void) => () => { if (scene.current) f(scene.current); };
  return (
    <div className="solid">
      <div className="solid-view" role="group" aria-label={title}>
        <canvas key={again} ref={canvas} role="img" aria-label={`${title}. ${shown.placed.map((p) => label(p.id)).join(', ')}`} />
        {state === 'ready' && shown.placed.map((p) => {
          const h = shown.items.find((i) => i.id === p.id)?.h;
          return <button key={p.id} type="button" className="name" aria-pressed={shown.selected === p.id} ref={(el) => { if (el) tags.current.set(p.id, el); else tags.current.delete(p.id); }} onClick={() => onSelect(p.id)} onKeyDown={(e) => onKey(e, p)}>
            {label(p.id)}{h && <span className="num">{h}<span className="sr"> 센티미터 높이</span></span>}</button>;
        })}
        {state !== 'ready' && <div className="solid-say" role="status">
          {state === 'loading' ? <p>3D 그림을 여는 중이에요.</p> : state === 'none' ? <p>이 기기에서는 3D 그림을 열지 못했어요. 위에서 본 그림은 그대로 쓸 수 있어요.</p>
            : <><p>3D 그림을 받아 오지 못했어요. 인터넷 연결을 확인해 주세요.</p><button type="button" className="dt-btn dt-btn--weak" onClick={() => { setState('loading'); setAgain(again + 1); }}>다시 열기</button></>}
        </div>}
      </div>
      <div className="keys solid-keys" role="group" aria-label="보는 방향">
        {([['spin-left', '왼쪽으로 돌려 보기', (s) => s.spin(-45)], ['spin-right', '오른쪽으로 돌려 보기', (s) => s.spin(45)], ['up', '더 위에서 보기', (s) => s.lift(12)], ['down', '더 옆에서 보기', (s) => s.lift(-12)], ['add', '크게 보기', (s) => s.scale(1.25)], ['less', '작게 보기', (s) => s.scale(0.8)]] as [Parameters<typeof Icon>[0]['name'], string, (s: RoomScene) => void][]).map(([i, t, f]) =>
          <button key={i} type="button" className="dt-btn dt-btn--weak dt-btn--icon" aria-label={t} title={t} disabled={state !== 'ready'} onClick={act(f)}><Icon name={i} /></button>)}
      </div>
    </div>
  );
}
