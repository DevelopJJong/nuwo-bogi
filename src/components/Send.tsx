'use client';
import { useState, type MouseEvent, type RefObject } from 'react';
import type { PlannerData } from '@/lib/data.ts';
import { picture } from '@/lib/picture.ts';
import { isSplit, kindOf, roomsOf, tagsOf } from '@/lib/home.ts';
import { unitStore } from '@/lib/saved.ts';
import type { View } from '@/lib/start.ts';
import { areaText } from '@/lib/words.ts';
import type { Shot } from '@/three/scene.ts';
import { Icon } from './icons.tsx';

type Props = {
  data: PlannerData; view: View; title: string; about: string; own: boolean; main: boolean; saved: boolean;
  label: (id: string) => string; link: () => string; onSave: () => string; onVisit: () => void; shot: RefObject<(() => Shot) | null>;
};
const touch = () => matchMedia('(pointer: coarse)').matches;
const quit = (e: unknown) => e instanceof DOMException && e.name === 'AbortError'; // 보내기 창을 그냥 닫음

/** 보고 있는 방으로 이어서 할 일: 보내기, 담기, 그림 저장 */
export function Send({ data, view, title, about, own, main, saved, label, link, onSave, onVisit, shot }: Props) {
  const [said, setSaid] = useState(''), [url, setUrl] = useState(''), [drawing, setDrawing] = useState(false);

  const send = async () => {
    const to = link(), text = `${about}. ${title}.`;
    setUrl('');
    if (touch() && navigator.share) {
      try { await navigator.share({ title: '누워보기', text, url: to }); setSaid(''); return; } catch (e) { if (quit(e)) return; }
    }
    try { await navigator.clipboard.writeText(`${text}\n${to}`); setSaid('주소를 복사했어요. 대화창에 붙여 넣으면 이 방이 그대로 열려요.'); }
    catch { setSaid('주소를 복사하지 못했어요. 아래 주소를 길게 눌러 복사해 주세요.'); setUrl(to); }
  };
  const save = async (e: MouseEvent<HTMLButtonElement>) => {
    const svg = e.currentTarget.closest('.room')?.querySelector<SVGSVGElement>('.plan svg'), solid = shot.current?.();
    if (!svg && !solid) { setUrl(''); setSaid('지금은 3D 그림이 없어서 저장하지 못했어요. 위에서 놓기를 고르면 그 그림을 저장할 수 있어요.'); return; }
    setDrawing(true); setUrl('');
    try {
      const { home, placed, m2 } = view, many = roomsOf(home).length > 1, at = svg?.viewBox.baseVal;
      const inside = (x: number, y: number) => !!at && x > at.x && y > at.y && x < at.x + at.width && y < at.y + at.height; // 한 방만 크게 보고 있을 때
      const blob = await picture(solid ?? svg!, {
        title, lines: [about, `${many ? isSplit(home) ? '방과 주방' : `방 ${kindOf(home)}개와 거실` : `가로 ${(home.spaces[0].room.w / 100).toFixed(1)}m, 세로 ${(home.spaces[0].room.h / 100).toFixed(1)}m`}, 살림 놓을 바닥 ${areaText(m2, unitStore.read())}`],
        labels: solid ? [] : [
          ...tagsOf(home, placed).map((t) => ({ text: [t.name], x: t.x, y: t.y })),
          ...placed.map((p) => ({ text: label(p.id) === '세탁건조기' ? ['세탁', '건조기'] : label(p.id).split(' ').slice(0, 3), x: p.rect.x + p.rect.w / 2, y: p.rect.y + (p.id === 'bed' ? p.rect.h - 16 : p.rect.h / 2) })),
        ].filter((l) => inside(l.x, l.y)).map((l) => ({ ...l, x: l.x - at!.x, y: l.y - at!.y })),
        foot: ['누워보기', `출처: GenRank.com ${data.week}${own ? '' : ', 국토교통부 실거래가'}`],
      });
      const file = new File([blob], '누워보기.png', { type: 'image/png' });
      if (touch() && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file] }); setSaid(''); return; } catch (err) { if (quit(err)) return; }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      setSaid('방 그림을 저장했어요.');
    } catch { setSaid('그림을 만들지 못했어요. 화면을 캡처해서 보내 주세요.'); }
    finally { setDrawing(false); }
  };

  return (
    <div className="next">
      <button type="button" className={main ? 'dt-btn dt-btn--primary' : 'dt-btn dt-btn--weak'} onClick={send}><Icon name="send" />같이 볼 사람에게 보내기</button>
      <button type="button" className="dt-btn dt-btn--ghost" aria-label={saved ? '이 방을 담았어요' : '이 방 담기'} disabled={saved} onClick={() => { setUrl(''); setSaid(onSave()); }}><Icon name="add" />{saved ? '담았어요' : '담기'}</button>
      <button type="button" className="dt-btn dt-btn--ghost" aria-label="그림 저장하기" disabled={drawing} onClick={save}><Icon name="image" />그림 저장</button>
      <button type="button" className="dt-btn dt-btn--ghost" aria-label="방 보러 갈 때 잴 것 보기" onClick={onVisit}><Icon name="check" />잴 것 보기</button>
      <p role="status" className="sub">{said}</p>
      {url && <input readOnly value={url} aria-label="보낼 주소" onFocus={(e) => e.target.select()} />}
    </div>
  );
}
