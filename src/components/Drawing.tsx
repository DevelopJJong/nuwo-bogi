// 위에서 내려다본 바닥 그림. 글자와 누르는 자리는 RoomPlan이 위에 얹는다. 단위 cm.
import { useId } from 'react';
import type { Door, Home, Wet } from '@/lib/home.ts';
import type { Item, Placed, Rect, Room } from '@/lib/layout.ts';
import type { Aircon } from '@/lib/aircon.ts';
import { WINDOW_W, windowsOf, type Window } from '@/lib/windows.ts';
import { FULL, leavesOf, tipOf, type Opened } from '@/lib/doors.ts';
import { bathSpots, counterTurn, hallOf, wallsOf } from '@/lib/walls.ts';

export const PAD = 9; // 벽 두께까지 보이도록 둘레에 두는 여백
export const outline = (r: Room) => r.notch
  ? `M0 0H${r.w - r.notch.w}V${r.notch.h}H${r.w}V${r.h}H0Z` : `M0 0H${r.w}V${r.h}H0Z`;

const turned = (r: Rect, turn: number) =>
  turn === 0 ? `translate(${r.x} ${r.y})` : turn === 1 ? `translate(${r.x + r.w} ${r.y}) rotate(90)`
    : turn === 2 ? `translate(${r.x + r.w} ${r.y + r.h}) rotate(180)` : `translate(${r.x} ${r.y + r.h}) rotate(-90)`;

const each = (n: number) => Array.from({ length: n }, (_, i) => i);
/** 등이 위쪽 벽에 닿은 모습. w는 벽을 따라가는 길이, d는 벽에서 나오는 깊이. 이름표가 가운데 오므로 가운데는 비워 둔다. */
function Shape({ it }: { it: Item }) {
  const { w, d } = it, id = it.look ?? it.id;
  const box = (fill = 'pl-paper') => <rect width={w} height={d} rx="3" className={fill} />;
  if (id === 'bed') {
    const two = w >= 135, pw = two ? w * 0.42 : Math.min(60, w * 0.62), at = two ? [w * 0.06, w * 0.52] : [(w - pw) / 2];
    return <>
      {box('pl-wood')}
      <rect x="3" y="5" width={w - 6} height={d - 8} rx="7" className="pl-sheet" />
      {at.map((x) => <g key={x}><rect x={x} y="10" width={pw} height="33" rx="10" className="pl-sheet" /><path d={`M${x + 8} 37Q${x + pw / 2} 41 ${x + pw - 8} 37`} className="pl-crease" /></g>)}
      <path d={`M1.5 62Q${w / 2} 58 ${w - 1.5} 62V${d - 9}a7 7 0 0 1 -7 7H8.5a7 7 0 0 1 -7 -7Z`} className="pl-blanket" />
      <path d={each(Math.floor((d - 92) / 30)).map((i) => `M4 ${106 + i * 30}H${w - 4}`).join('') + each(Math.max(1, Math.round(w / 32) - 1)).map((i, _, all) => `M${(w / (all.length + 1)) * (i + 1)} 80V${d - 5}`).join('')} className="pl-stitch" />
      <path d={`M1.5 62Q${w / 2} 58 ${w - 1.5} 62V77Q${w / 2} 73 1.5 77Z`} className="pl-fold" />
    </>;
  }
  if (id === 'sofa') {
    const n = Math.max(1, Math.round((w - 32) / 66)), c = (w - 32) / n;
    return <>
      <rect width={w} height={d} rx="9" className="pl-linen" />
      <rect x="15" y="17" width={w - 30} height={d - 19} rx="5" className="pl-pad" />
      <path d={each(n - 1).map((i) => `M${16 + c * (i + 1)} 18V29M${16 + c * (i + 1)} ${d - 15}V${d - 3}`).join('')} className="pl-line" />
      <path d={`M15 21V${d - 5}M${w - 15} 21V${d - 5}M9 17H${w - 9}`} className="pl-line" />
      <rect x="-10" y="-10" width="20" height="20" rx="4" transform={`translate(${w - 31} 31) rotate(18)`} className="pl-rust" />
    </>;
  }
  if (id === 'fridge') return <>
    {box()}<path d={`M1 ${d - 8}H${w - 1}V${d - 3}a2 2 0 0 1 -2 2H3a2 2 0 0 1 -2 -2Z`} className="pl-shade" />
    <path d={`M1 ${d - 8}H${w - 1}`} className="pl-line" /><path d={`M${w - 7} ${d - 3.5}H${w - 21}`} className="pl-grip" />
    <path d={each(3).map((i) => `M${w * 0.24} ${5 + i * 3}H${w * 0.76}`).join('')} className="pl-crease" />
  </>;
  if (id === 'washer') return <>
    <rect width={w} height={d - 4} rx="4" className="pl-paper" />
    <path d={`M${w * 0.24} ${d - 4}Q${w / 2} ${d + 4} ${w * 0.76} ${d - 4}Z`} className="pl-glass" />
    <path d={`M1 ${d - 17}H${w - 1}`} className="pl-line" />
    <rect x={w * 0.1} y={d - 13.5} width={w * 0.24} height="6" rx="1.5" className="pl-shade" /><circle cx={w * 0.5} cy={d - 10.5} r="3.6" className="pl-line" /><path d={`M${w * 0.68} ${d - 10.5}h3M${w * 0.76} ${d - 10.5}h3M${w * 0.84} ${d - 10.5}h3`} className="pl-line" />
  </>;
  if (id === 'tv') return <>
    <ellipse cx={w / 2} cy={d / 2} rx={Math.min(w * 0.36, d * 0.62)} ry={d / 2 - 1} className="pl-soft" />
    <rect y={d * 0.16} width={w} height="6" rx="2.6" className="pl-ink" /><path d={`M4 ${d * 0.16 + 7.6}H${w - 4}`} className="pl-screen" />
  </>;
  if (id === 'wardrobe' || id === 'closet') {
    const n = Math.max(2, Math.round(w / 45)), c = w / n;
    return <>
      {box(id === 'closet' ? 'pl-soft' : 'pl-paper')}
      <path d={`M6 ${d * 0.2}H${w - 6}`} className="pl-line" />
      <path d={each(Math.floor((w - 18) / 9)).map((i) => `M${11 + i * 9} ${d * 0.2 - 5}l${i % 3 ? 1.5 : -1} 10`).join('')} className="pl-crease" />
      {each(n).map((i) => <rect key={i} x={i * c + 0.8} y={d - 5.5 - (id === 'closet' && i % 2 ? 2.5 : 0)} width={c - 1.6} height="5" rx="1" className="pl-sheet" />)}
      <path d={each(n).map((i) => `M${i * c + (i % 2 ? 7 : c - 7)} ${d + 0.6}v1.6`).join('')} className="pl-grip" />
    </>;
  }
  if (id === 'desk') return <>
    <path d={`M${w / 2 - 19} ${d + 36}Q${w / 2} ${d + 45} ${w / 2 + 19} ${d + 36}`} className="pl-back" /><rect x={w / 2 - 21} y={d - 4} width="42" height="38" rx="11" className="pl-wood" />
    {box('pl-wood')}
    <g transform={`translate(${w * 0.16} 13)`}><rect x="-14" y="0" width="28" height="20" rx="2" className="pl-shade" /><rect x="-14" y="-4" width="28" height="4.5" rx="1.5" className="pl-ink" /><path d="M-10 5H10M-10 9H10M-4 15.5H4" className="pl-crease" /></g>
    <circle cx={w - 17} cy="16" r="9" className="pl-green" /><circle cx={w - 17} cy="16" r="3" className="pl-lamp" />
    <rect x={w - 34} y={d - 21} width="24" height="16" rx="1.5" className="pl-rust" /><path d={`M${w - 30} ${d - 21}v16`} className="pl-stitch" />
  </>;
  if (id === 'sink') return <Counter w={w} d={d} />;
  if (id === 'block') return <><rect width={w} height={d} className="pl-block" /><path d={each(Math.floor((w + d) / 12)).map((i) => { const k = (i + 1) * 12; return `M${Math.min(k, w)} ${Math.max(0, k - w)}L${Math.max(0, k - d)} ${Math.min(k, d)}`; }).join('')} className="pl-crease" /></>;
  if (id === 'shelf') return <>
    {box('pl-wood')}
    {each(Math.floor((w - 8) / 6)).filter((i) => i % 7 !== 5).map((i) => <rect key={i} x={4 + i * 6} y="4" width="5" height={d * (0.42 + ((i * 5) % 4) * 0.05)} rx="0.8" className={i % 4 === 1 ? 'pl-blanket' : i % 4 === 3 ? 'pl-shade' : 'pl-sheet'} />)}
  </>;
  if (id === 'rack') return <>
    <rect width={w} height={d} rx="3" className="pl-frame" />
    <path d={each(6).map((i) => `M2 ${(d / 7) * (i + 1)}H${w - 2}`).join('')} className="pl-line" />
    <rect x={w * 0.08} y="3" width={w * 0.2} height={d - 6} rx="2" className="pl-blanket" /><rect x={w * 0.72} y="6" width={w * 0.2} height={d - 14} rx="2" className="pl-sheet" />
  </>;
  if (id === 'hanger') { const n = Math.max(1, Math.round((w - 16) / 9.2)); return <>
    <rect y="2" width={w} height={d - 4} rx="1" className="pl-wood" /><rect x={w * 0.25 - 15} y={d / 2 - 12} width="30" height="24" rx="2" className="pl-green" /><rect x={w * 0.735 - 15} y={d / 2 - 11} width="30" height="22" rx="1" className="pl-shade" />
    {each(n).map((i) => <rect key={i} x={8 + ((w - 16) * (i + 0.5)) / n - 1.8} y={d / 2 - Math.min(21, d / 2)} width="3.6" height={Math.min(42, d)} rx="1" className={['pl-blanket', 'pl-sheet', 'pl-rust', 'pl-green', 'pl-linen'][i % 5]} />)}
    <path d={`M4 ${d / 2}H${w - 4}`} className="pl-grip" />
  </>; }
  if (id === 'drawer') return <><rect width={w} height={d - 2} rx="1" className="pl-wood" /><path d={`M${w * 0.35} ${d - 0.5}H${w * 0.65}`} className="pl-grip" /></>;
  if (id === 'gap') return <>{box()}<path d={`M1.5 3H${w - 1.5}M1.5 ${d - 3}H${w - 1.5}`} className="pl-line" />{[0.2, 0.5, 0.8].map((q, i) => <circle key={q} cx={w / 2} cy={d * q} r={Math.min(4.3, w * 0.3)} className={['pl-sheet', 'pl-wood', 'pl-rust'][i]} />)}</>;
  if (id === 'table') return <><rect width={w} height={d} rx={Math.min(w, d) * 0.14} className="pl-wood" /><circle cx={w / 2} cy={d * 0.18} r={d * 0.11} className="pl-sheet" /><circle cx={w / 2} cy={d * 0.82} r={d * 0.11} className="pl-sheet" /></>;
  if (id === 'micro') return <>{box('pl-wood')}<rect x="5" y="4" width={w - 10} height={d - 8} rx="3" className="pl-sheet" /><path d={`M8 ${d - 5}H${w * 0.66}`} className="pl-glassline" /><path d={`M${w * 0.74} ${d - 5}h2M${w * 0.82} ${d - 5}h2`} className="pl-grip" /></>;
  return <>{box()}<rect x="4" y="4" width={w - 8} height={d - 8} rx="2" className="pl-shade" /></>;
}

/** 싱크대. 개수대와 화구 */
const Counter = ({ w, d, built }: { w: number; d: number; built?: boolean }) => {
  const s = Math.min(44, w * 0.44), y = d * 0.24, h = d * 0.56, hob = Math.min(48, w - s - 20), r = Math.min(9, hob * 0.24), two = hob > 34;
  return <>
    <rect width={w} height={d} rx="2" className="pl-top" />
    <rect x={7} y={y} width={s} height={h} rx="6" className="pl-basin" /><circle cx={7 + s / 2} cy={y + h * 0.56} r="2.6" className="pl-line" />
    <path d={`M${7 + s / 2} ${y - 5}v11`} className="pl-tap" />
    {hob > 16 && <><rect x={w - hob - 6} y={y - 2} width={hob} height={h + 4} rx="4" className="pl-ink" />
      {(two ? [0.29, 0.71] : [0.5]).map((k) => <circle key={k} cx={w - hob - 6 + hob * k} cy={y + h / 2} r={r} className="pl-ring" />)}</>}
    {/* 싱크대 아래 세탁기 문 */}
    {built && <><rect x={w - 59.5} y="2" width="58" height={d - 3} rx="2" className="pl-built" /><path d={`M${w - 51} ${d}Q${w - 30} ${d + 9} ${w - 9} ${d}Z`} className="pl-glass" /></>}
  </>;
};
const Air = ({ w, d }: { w: number; d: number }) => <g><rect width={w} height={d} rx="3" className="pl-air" /></g>;
/** 화장실 바닥 타일과 변기, 세면대. 실제 배치가 아니라 화장실이라는 표시다. */
function Bath({ at, home }: { at: Wet; home: Home }) {
  const { x, y, w, h } = at, { toilet: t, basin: b } = bathSpots(at, home), step = (n: number) => each(Math.floor((n - 1) / 30));
  return <>
    <rect x={x} y={y} width={w} height={h} className="pl-tile" /><path d={step(w).map((i) => `M${x + (i + 1) * 30} ${y}v${h}`).join('') + step(h).map((i) => `M${x} ${y + (i + 1) * 30}h${w}`).join('')} className="pl-grout" />
    <g transform={`translate(${t.x} ${t.y}) rotate(${t.turn * 90})`}><path d="M-13 -9H13Q17 4 13 18Q8 29 0 29T-13 18Q-17 4 -13 -9Z" className="pl-paper" /><path d="M-8.5 0Q-11 8 -8 15.5Q-5 22.5 0 22.5T8 15.5Q11 8 8.5 0Q0 -4 -8.5 0Z" className="pl-basin" /><rect x="-18" y="-24" width="36" height="14" rx="3.5" className="pl-paper" /><path d="M-3 -17H3" className="pl-grip" /></g>
    {b && <g transform={`translate(${b.x} ${b.y}) rotate(${b.turn * 90})`}><path d="M-22 -18H22V4Q20 18 0 18T-22 4Z" className="pl-paper" /><ellipse cy="2" rx="15" ry="10" className="pl-basin" /><path d="M0 -15v9" className="pl-tap" /></g>}
  </>;
}
/** 문짝이 열리는 자리. 가로 벽의 문은 위쪽 방으로, 세로 벽의 문은 오른쪽 방으로 열린다. */
const swing = ({ x, y, len, down }: Door) => (down ? `M${x} ${y}h${len}a${len} ${len} 0 0 1 ${-len} ${len}` : `M${x} ${y}v${-len}a${len} ${len} 0 0 1 ${len} ${len}`);

/** 누운 사람. 머리가 위쪽(0,0), 발이 아래쪽. cover면 이불을 가슴까지 덮는다. */
function Person({ tall, cover }: { tall: number; cover?: boolean }) {
  const r = tall * 0.062, neck = r * 2 + 1, hip = tall * 0.53, foot = tall - 2;
  const body = `M-7 ${neck}Q-20 ${neck + 1} -22 ${neck + 13}L-19 ${hip}H19L22 ${neck + 13}Q20 ${neck + 1} 7 ${neck}Z`;
  const quilt = `M-23 64Q-22 ${hip - 6} -19 ${hip + 8}Q-15 ${tall * 0.8} -14 ${foot - 9}Q-13 ${foot + 3} 0 ${foot + 3}T14 ${foot - 9}Q15 ${tall * 0.8} 19 ${hip + 8}Q22 ${hip - 6} 23 64Q0 60 -23 64Z`;
  return <g>
    {cover ? <><path d={`M-7 ${neck}Q-21 ${neck + 1} -23 ${neck + 14}V62Q0 58 23 62V${neck + 14}Q21 ${neck + 1} 7 ${neck}Z`} className="pl-shirt" /><path d={quilt} className="pl-quilt" /></> : <>
      <path d={`M-20 ${neck + 9}Q-29 ${neck + 30} -26 ${hip}M20 ${neck + 9}Q29 ${neck + 30} 26 ${hip}`} className="pl-arm" />
      <path d={`M-8 ${hip - 4}L-9 ${foot - 4}M8 ${hip - 4}L9 ${foot - 4}`} className="pl-leg" /><path d={body} className="pl-shirt" />
    </>}
    <circle cy={r} r={r} className="pl-face" />
    <path d={`M${-r} ${r * 1.05}A${r} ${r} 0 1 1 ${r} ${r * 1.05}Q${r * 0.75} ${r * 0.45} 0 ${r * 0.5}T${-r} ${r * 1.05}Z`} className="pl-ink" />
    <path d={`M${-r * 0.55} ${r * 1.18}q${r * 0.18} ${r * 0.2} ${r * 0.36} 0M${r * 0.19} ${r * 1.18}q${r * 0.18} ${r * 0.2} ${r * 0.36} 0`} className="pl-eye" />
  </g>;
}

/** 방 밖에 남은 살림 하나 */
export const Alone = ({ it }: { it: Item }) => <svg viewBox={`-2 -2 ${it.w + 4} ${it.d + 4}`} aria-hidden="true" className="drawing"><Shape it={it} /></svg>;

/** 살림 하나와 그 앞에 비워 둘 자리. 바닥 위에 놓인 모습 */
export const Footprint = ({ it, say }: { it: Item; say: string }) => (
  <svg viewBox={`-3 -3 ${it.w + 6} ${it.d + it.front + 6}`} role="img" aria-label={say} className="drawing">
    <rect width={it.w} height={it.d + it.front} className="pl-floor" />
    {it.front > 0 && <rect y={it.d} width={it.w} height={it.front} className="pl-zone" />}
    <Shape it={it} />
  </svg>
);

type Props = {
  home: Home; placed: Placed[]; items: Item[]; zones: Record<string, Rect[]>;
  bad: Rect[]; blocked: string[]; lie: { tall: number; on: 'bed' } | { tall: number; on: Rect } | null;
  doors?: Record<string, Opened[]>; // 열어 둔 문
  air?: Aircon | null; // 벽에 단 에어컨
  wins?: Window[]; // 창을 낼 자리. 없으면 여기서 어림한다
  part?: Rect; // 집에서 이 부분만 크게 그린다
  say?: string; // 그림을 글로 옮긴 것. 없으면 꾸밈으로 본다
};
export const Drawing = (p: Props) => <Plan {...p} id={useId()} />; // 한 화면에 그림이 여럿이라 이름이 겹치지 않게 한다
export function Plan({ home, placed, items, zones, bad, blocked, lie, part, id, air, wins, doors: ajar, say }: Props & { id: string }) {
  const floor = `floor${id}`, hatch = `hatch${id}`, plank = `plank${id}`, wood = { fill: `url(#${plank})` };
  const { spaces, wet, counter, doors } = home, see = part ?? { x: 0, y: 0, w: home.w, h: home.h };
  const bed = placed.find((p) => p.id === 'bed'), bedItem = items.find((i) => i.id === 'bed');
  const box = hallOf(home), bath = wet.find((x) => x.id === 'bath');
  const entry = wet.find((x) => x.id === 'entry');
  return (
    <svg viewBox={`${see.x - PAD} ${see.y - PAD} ${see.w + PAD * 2} ${see.h + PAD * 2}`} {...(say ? { role: 'img', 'aria-label': say } : { 'aria-hidden': true })} className="drawing">
      <defs>
        <clipPath id={floor}>{spaces.map((s) => <path key={s.id} d={outline(s.room)} transform={`translate(${s.x} ${s.y})`} />)}</clipPath>
        <pattern id={hatch} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9" className="pl-hatch" /></pattern>
        {/* 마루널. 폭 12cm에 이음매가 엇갈린다 */}
        <pattern id={plank} width="48" height="160" patternUnits="userSpaceOnUse"><rect width="48" height="160" className="pl-floor" />
          <rect x="12" width="12" height="70" className="pl-plank" /><rect x="36" y="40" width="12" height="80" className="pl-plank" /><rect y="110" width="12" height="50" className="pl-plank" />
          <path d="M0 0V160M12 0V160M24 0V160M36 0V160M0 30h12M0 110h12M12 70h12M12 150h12M24 20h12M24 100h12M36 40h12M36 120h12" className="pl-seam" /></pattern>
      </defs>
      {spaces.map((s) => <g key={s.id} transform={`translate(${s.x} ${s.y})`}>
        {s.id === 'balcony' ? <path d={outline(s.room)} className="pl-tile" /> : <path d={outline(s.room)} style={wood} />}
      </g>)}
      {box && <rect x={box.x} y={box.y} width={box.w} height={box.h} style={wood} />}
      {entry && <rect x={entry.x} y={entry.y} width={entry.w} height={entry.h} className="pl-tile" />}
      {bath && <Bath at={bath} home={home} />}
      <g clipPath={`url(#${floor})`}>
        {placed.flatMap((p) => (zones[p.id] ?? []).map((z, i) => <rect key={p.id + i} x={z.x} y={z.y} width={z.w} height={z.h} className={blocked.includes(p.id) ? 'pl-zone pl-zone-bad' : 'pl-zone'} style={blocked.includes(p.id) ? { fill: `url(#${hatch})` } : undefined} />))}
      </g>
      {/* 방문은 방마다 왼쪽 아래 구석. 문이 열리는 80cm를 비워 둔다 */}
      {wallsOf(home).map((r, i) => (!r.door || r.door === 'out') && <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} className={r.door ? 'pl-sill' : 'pl-solid'} />)}
      {/* 창. 벽 속의 유리 두 짝 */}
      {(wins ?? windowsOf(home, placed, items, air)).map(({ wall: w, at }, i) => <g key={i} transform={w.down ? `translate(${w.x + w.w} ${at}) rotate(90)` : `translate(${at} ${w.y})`}><rect width={WINDOW_W} height={w.down ? w.w : w.h} className="pl-pane" /><path d={`M0 2.4H${WINDOW_W * 0.53}M${WINDOW_W * 0.47} 4.6H${WINDOW_W}`} className="pl-sash" /></g>)}
      {doors.map((d, i) => d.swing && <path key={i} d={swing(d)} className="pl-door" />)}
      {/* 옆으로 미는 방문. 반쯤 열린 모습 */}
      {doors.map((d, i) => d.slide && <rect key={i} x={d.x + d.len * 0.5} y={d.y - 1.5} width={d.len * 0.5} height="3" className="pl-paper" />)}
      {/* 베란다로 나가는 미닫이 유리문 두 짝 */}
      {doors.map((d, i) => d.glass && <g key={i} className="pl-paper"><rect x={d.x} y={d.y - 3} width={d.len * 0.54} height="3" /><rect x={d.x + d.len * 0.46} y={d.y} width={d.len * 0.54} height="3" /></g>)}
      {/* 살림이 바닥에 드리운 그늘 */}
      {placed.map((p) => <rect key={p.id} x={p.rect.x + 2} y={p.rect.y + 4} width={p.rect.w} height={p.rect.h} rx="4" className="pl-shadow" />)}
      {counter && <g transform={turned(counter, counterTurn(counter))}><Counter w={Math.max(counter.w, counter.h)} d={Math.min(counter.w, counter.h)} built={home.built} /></g>}
      {placed.map((p) => { const it = items.find((i) => i.id === p.id); return it && <g key={p.id} transform={turned(p.rect, p.turn)}><Shape it={it} /></g>; })}
      {ajar && placed.map((p) => { const it = items.find((i) => i.id === p.id), open = ajar[p.id]; return it && open && <g key={p.id} transform={turned(p.rect, p.turn)}>
        {leavesOf(it).map((l, i) => {
          if (l.slide) return i % 2 === 0 && <path key={i} d={`M${l.hinge + l.len} ${it.d + 4}h${l.len * 0.8}m-7 -4l7 4l-7 4`} className="pl-leaf" />;
          const { angle, by } = open[i], [x, y] = tipOf(l, it.d, angle), [ex, ey] = tipOf(l, it.d, FULL);
          return <g key={i}>
            <path d={`M${l.hinge + l.side * l.len} ${it.d}A${l.len} ${l.len} 0 0 ${l.side > 0 ? 1 : 0} ${ex} ${ey}`} className={by ? 'pl-arc-bad' : 'pl-arc'} />
            <path d={`M${l.hinge} ${it.d}L${x} ${y}`} className={by ? 'pl-leaf-bad' : 'pl-leaf'} />{by && <circle cx={x} cy={y} r="5" className="pl-stop" />}
          </g>;
        })}
      </g>; })}
      {lie && lie.on === 'bed' && bed && bedItem && <g transform={`${turned(bed.rect, bed.turn)} translate(${bedItem.w / 2} 12)`}><Person tall={lie.tall} cover /></g>}
      {lie && lie.on !== 'bed' && <g transform={lie.on.w > lie.on.h ? `translate(${lie.on.x + 5} ${lie.on.y + lie.on.h / 2}) rotate(-90)` : `translate(${lie.on.x + lie.on.w / 2} ${lie.on.y + 5})`}><Person tall={lie.tall} /></g>}
      {/* 벽걸이 에어컨. 머리 위에 있어서 반쯤 비치게 그린다 */}
      {air && <g transform={turned(air.rect, air.turn)}><Air w={Math.max(air.rect.w, air.rect.h)} d={Math.min(air.rect.w, air.rect.h)} /></g>}
      {bad.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} className="pl-bad" />)}
    </svg>
  );
}
