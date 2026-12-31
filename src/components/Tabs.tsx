'use client';
import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Icon } from './icons.tsx';

export type Tab = { id: string; name: string; icon: Parameters<typeof Icon>[0]['name']; count?: number; body: ReactNode };

/** 넓은 화면에서는 그림 오른쪽 패널, 휴대폰에서는 아래에 붙는 메뉴. 안 보이는 칸도 문서에는 남아 있다. */
export function Tabs({ tabs, now, result, onTab }: { tabs: Tab[]; now: string; result: string | null; onTab: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const open = (id: string) => {
    onTab(id);
    const el = box.current;
    if (!el) return;
    el.querySelector('.panel-body')?.scrollTo({ top: 0 });
    if (matchMedia('(max-width: 1023px)').matches) el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const key = (e: KeyboardEvent, i: number) => {
    const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const next = tabs[(to + tabs.length) % tabs.length].id;
    onTab(next); document.getElementById(`tab-${next}`)?.focus();
  };
  const show = () => { const m = document.querySelector('.modes'); m?.scrollIntoView({ block: 'start' }); m?.querySelector<HTMLElement>('input:checked')?.focus({ preventScroll: true }); };
  return (
    <div className="panel" ref={box}>
      <div className="menu" role="tablist" aria-label="메뉴">
        {tabs.map((t, i) => <button key={t.id} id={`tab-${t.id}`} type="button" role="tab" aria-selected={now === t.id} aria-controls={`panel-${t.id}`} tabIndex={now === t.id ? 0 : -1} onClick={() => open(t.id)} onKeyDown={(e) => key(e, i)}>
          <Icon name={t.icon} size={22} /><span>{t.name}{!!t.count && <span className="count num"> {t.count}</span>}</span></button>)}
      </div>
      {result && <div className="now"><b>{result}</b><button type="button" className="dt-btn dt-btn--ghost dt-btn--s" onClick={show}>그림 보기</button></div>}
      <noscript><style>{'.panel-body > div[hidden] { display: grid } .menu, .now { display: none }'}</style></noscript>
      <div className="panel-body">
        {tabs.map((t) => <div key={t.id} id={`panel-${t.id}`} role="tabpanel" aria-labelledby={`tab-${t.id}`} hidden={now !== t.id}>{t.body}</div>)}
      </div>
    </div>
  );
}
