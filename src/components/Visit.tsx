'use client';
import { useState } from 'react';
import { visitStore } from '@/lib/saved.ts';
import { calendar, dayOf, daysTo, dayText, isDay } from '@/lib/visit.ts';

type Props = { name: string; list: string[]; code: string; onMeasure: () => void };

/** 방 보러 가는 날을 정하고, 그날 잴 것을 달력에 넣는다. */
export function Visit({ name, list, code, onMeasure }: Props) {
  const visit = visitStore.use(), [said, setSaid] = useState('');
  const put = () => {
    if (!visit) return;
    const url = `${location.origin}${location.pathname}#${visit.code}`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([calendar({ ...visit, url, id: `${visit.date}-${Date.now().toString(36)}` })], { type: 'text/calendar;charset=utf-8' }));
    a.download = '방 보러 가는 날.ics'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    setSaid('달력 파일을 만들었어요. 열면 잴 것과 이 방 주소가 함께 들어가요.');
  };
  return (
    <section className="block visit" aria-labelledby="visit">
      <h2 id="visit">방 보러 가는 날</h2>
      <p className="lead">줄자 하나면 돼요. {name} 그림과 견줘 볼 것만 골랐어요.</p>
      <ol className="measure">{list.map((x) => { const i = x.indexOf('. '); return <li key={x}>{i < 0 ? <b>{x}</b> : <><b>{x.slice(0, i)}</b><span>{x.slice(i + 2)}</span></>}</li>; })}</ol>
      <label className="day">보러 가는 날<input id="visit-day" type="date" value={visit?.date ?? ''} onChange={(e) => { setSaid(''); visitStore.write(isDay(e.target.value) ? { date: e.target.value, name, code, list } : null); }} /></label>
      <div className="keys">
        <button type="button" className="dt-btn dt-btn--weak" disabled={!visit} onClick={put}>달력에 넣기</button>
        <button type="button" className="dt-btn dt-btn--ghost" onClick={onMeasure}>잰 크기 넣기</button>
      </div>
      <p className="sub" role="status">{said || (visit ? '이 기기에만 남겨 둬요. 그날 다시 열면 알려 드려요.' : '날을 고르면 달력에 넣을 수 있어요.')}</p>
    </section>
  );
}

/** 날을 정해 둔 사람이 다시 왔을 때 맨 위에 보이는 한 줄 */
export function VisitNote({ code, onMeasure }: { code: string; onMeasure: () => void }) {
  const visit = visitStore.use();
  if (!visit) return null;
  const n = daysTo(visit.date, dayOf(new Date())), here = visit.code === code;
  if (n < -14) return null;
  return (
    <div className="notice visit-note">
      <p><b>{n > 0 ? `${dayText(visit.date)}, ${n}일 뒤에 방을 보러 가요.` : n === 0 ? '오늘 방을 보러 가는 날이에요.' : '방은 잘 보고 왔나요?'}</b> {n > 0 ? visit.name : '잰 가로와 세로를 넣으면 진짜 크기로 다시 놓아요.'}</p>
      <div className="keys">
        {n <= 0 && <button type="button" className="dt-btn dt-btn--weak" onClick={onMeasure}>잰 크기 넣기</button>}
        {!here && <button type="button" className="dt-btn dt-btn--weak" onClick={() => { location.hash = visit.code; }}>그 방 열기</button>}
        <button type="button" className="dt-btn dt-btn--ghost" onClick={() => visitStore.write(null)}>지우기</button>
      </div>
    </div>
  );
}
