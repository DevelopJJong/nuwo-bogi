'use client';
import { useState } from 'react';
import type { Choice, ItemInfo, PlannerData } from '@/lib/data.ts';
import { cleanName, MAX_MORE, NAME } from '@/lib/share.ts';
import type { Mine, Pick } from '@/lib/start.ts';
import { josa, sizeText } from '@/lib/words.ts';
import { Alone } from './Drawing.tsx';
import { Icon } from './icons.tsx';
import { nextId, THING_FIELDS } from './Fixtures.tsx';
import { SizeFields } from './SizeFields.tsx';
import { Week } from './When.tsx';

const BRAND_ONLY = ['wardrobe', 'desk', 'sofa'];
const about = (c: Choice) => c.onTop ? '책상 위에 올리는 제품이라 바닥 자리는 안 써요' : c.place ? `${sizeText(c.w, c.d)}${c.variant ? `, ${c.variant}` : ''}` : '크기 확인 전이라 아직 못 놓아요';
const without = (mine: Pick['mine'], key: string) => Object.fromEntries(Object.entries(mine).filter(([k]) => k !== key));

/** 살림 하나. AI가 추천한 제품에서 고르거나, 가진 것을 재서 넣는다. */
function Row({ info, pick, left, where, week, onPick }: { info: ItemInfo; pick: Pick; left: boolean; where: string; week: string; onPick: (p: Pick) => void }) {
  const [open, setOpen] = useState(false);
  const c = info.choices[pick.chosen[info.key]], on = !pick.off.includes(info.key), id = `more-${info.key}`, mine: Mine | undefined = pick.mine[info.key];
  const lit = pick.off.filter((o) => o !== info.key), start = (): Mine => { const p = c.place!; return { w: p.w, d: p.d, h: p.h, front: p.front }; };
  const it = { ...c.place!, ...mine }, long = Math.max(it.w, it.d), big = 26 + 26 * Math.min(1, long / 215); // 작은 살림도 알아보게 조금 키운다
  return (
    <li className="item">
      <div className="item-row">
        <button type="button" className="item-open" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <span className="item-pic" aria-hidden="true"><span style={{ width: big * it.w / long, height: big * it.d / long }}><Alone it={it} /></span></span>
          <span><span className="item-label"><b>{info.label}</b><Icon name={open ? 'up' : 'down'} size={16} /></span>
            <span>{pick.have.includes(info.key) ? '방에 원래 있는 것' : mine ? '직접 잰 크기' : c.name}</span>
            <span className="sub num">{mine ? `${mine.w} x ${mine.d}cm` : about(c)}{left && `, ${where} 밖에 있어요`}</span></span>
        </button>
        <input type="checkbox" role="switch" className="dt-switch-l" checked={on} aria-label={`${info.label} ${where}에 놓기`}
          onChange={() => onPick({ ...pick, ...(info.key === 'washer' && !on ? { built: false } : {}), off: on ? [...pick.off, info.key] : lit, have: on ? pick.have.filter((k) => k !== info.key) : pick.have })} />
      </div>
      {!mine && <p className="item-from"><a href={info.question.url}>GenRank {c.rank}위, AI 답변 {info.question.answers}개 중 {c.mentions}개</a></p>}
      <div id={id} hidden={!open} className="choices">
        {!mine && c.drawnAs && <p className="sub">{BRAND_ONLY.includes(info.key) ? 'AI 추천은 브랜드까지예요. ' : ''}{c.drawnAs} 크기로 그렸어요.</p>}
        <div role="radiogroup" aria-label={`${info.label} 제품`} className="choices">
          {info.choices.map((x, i) => (
            <label key={x.id}>
              <input type="radio" name={`pick-${info.key}`} checked={!mine && pick.chosen[info.key] === i} disabled={!x.place}
                onChange={() => onPick({ ...pick, off: lit, have: pick.have.filter((k) => k !== info.key), mine: without(pick.mine, info.key), chosen: { ...pick.chosen, [info.key]: i } })} />
              <span>{x.rank}위 {x.name}<span className="sub">{about(x)}{x.drawnAs && `. ${x.drawnAs} 크기로 그려요`}</span></span>
            </label>
          ))}
          <label>
            <input type="radio" name={`pick-${info.key}`} checked={!!mine} onChange={() => onPick({ ...pick, off: lit, mine: { ...pick.mine, [info.key]: start() } })} />
            <span>직접 잰 크기<span className="sub">가진 {josa(info.label, '이나/나')} 다른 제품의 크기를 넣어요</span></span>
          </label>
        </div>
        {mine && <SizeFields name={info.label} value={{ ...mine, h: mine.h ?? c.place!.h! }} fields={THING_FIELDS} onChange={(m) => onPick({ ...pick, mine: { ...pick.mine, [info.key]: m } })} />}
        <p className="sub"><a href={`/item/${info.key}`}>{info.label} 1~{info.choices.length}위 크기 비교하기</a>, <a href={info.question.url}>GenRank <Week t={week} /></a></p>
        <p className="sub">크기 출처: {info.choices.filter((x) => x.source).map((x, i) => <span key={x.id}>{i > 0 && ', '}<a href={x.source!}>{x.rank}위 {x.sourceBy === '판매처' ? '판매처' : '제조사'}</a></span>)}</p>
      </div>
    </li>
  );
}

/** 목록에 없는 내 살림을 이름과 크기로 더한다. */
function AddMore({ pick, onPick }: { pick: Pick; onPick: (p: Pick) => void }) {
  const [name, setName] = useState(''), [size, setSize] = useState({ w: 60, d: 40, h: 75, front: 0 }), full = pick.more.length >= MAX_MORE, ok = cleanName(name) !== '';
  return (
    <form className="add" onSubmit={(e) => { e.preventDefault(); if (!ok || full) return; onPick({ ...pick, more: [...pick.more, { ...size, id: nextId('my', pick.more), name: cleanName(name) }] }); setName(''); }}>
      <label className="add-name"><span>이름</span><input value={name} maxLength={NAME} onChange={(e) => setName(e.target.value)} /></label>
      <SizeFields name="새 살림" value={size} fields={THING_FIELDS} onChange={setSize} />
      <button type="submit" className="dt-btn dt-btn--weak" disabled={!ok || full}>내 살림 놓기</button>
      <p className="sub">{full ? `내 살림은 ${MAX_MORE}개까지 놓을 수 있어요.` : '앞에 비울 자리는 문을 열거나 앉을 때 필요한 만큼이에요.'}</p>
    </form>
  );
}

export function ItemList({ data, pick, left, where, onPick }: { data: PlannerData; pick: Pick; left: string[]; where: string; onPick: (p: Pick) => void }) {
  const added = data.extras.filter((e) => pick.extras.includes(e.key));
  return (
    <section className="block" aria-labelledby="items">
      <h2 id="items">{where}에 놓은 살림</h2>
      <p className="lead">누르면 다른 제품이나 직접 잰 크기로 바꿀 수 있어요. GenRank <Week t={data.week} /> 순위예요.</p>
      <ul className="items">{data.items.map((i) => <Row key={i.key} info={i} pick={pick} left={left.includes(i.key)} where={where} week={data.week} onPick={onPick} />)}</ul>
      <h3 id="extra">더 놓아 보기</h3>
      <p className="sub">흔한 크기로 놓아요. AI가 추천한 이름도 같이 보여 드려요.</p>
      <div className="chips" role="group" aria-labelledby="extra">
        {data.extras.map((e) => { const has = pick.extras.includes(e.key); return (
          <button key={e.key} type="button" className="dt-chip dt-chip--l" aria-pressed={has} onClick={() => onPick({ ...pick, extras: has ? pick.extras.filter((x) => x !== e.key) : [...pick.extras, e.key], mine: without(pick.mine, e.key) })}>{e.label}</button>); })}
      </div>
      {added.length + pick.more.length > 0 && (
        <ul className="things">
          {added.map((e) => { const m = { h: e.place.h!, ...(pick.mine[e.key] ?? { w: e.place.w, d: e.place.d, front: e.place.front }) }; return (
            <li key={e.key}><b>{e.label}</b><SizeFields name={e.label} value={m} fields={THING_FIELDS} onChange={(v) => onPick({ ...pick, mine: { ...pick.mine, [e.key]: v } })} />
              {e.ask && <p className="sub">AI가 추천한 {e.ask.brand ? '작은 집 가구 브랜드는' : '것은'} {e.ask.top.map((t) => `${t.name}(답변 ${e.ask!.answers}개 중 ${t.mentions}개)`).join(', ')}예요. <a href={e.ask.url}>GenRank <Week t={data.week} /></a></p>}</li>); })}
          {pick.more.map((m) => (
            <li key={m.id}>
              <div className="thing"><b>{m.name}</b><button type="button" className="dt-btn dt-btn--ghost dt-btn--s" aria-label={`${m.name} 지우기`} onClick={() => onPick({ ...pick, more: pick.more.filter((x) => x.id !== m.id) })}>지우기</button></div>
              <SizeFields name={m.name} value={{ w: m.w, d: m.d, h: m.h ?? data.plainHeight, front: m.front }} fields={THING_FIELDS} onChange={(v) => onPick({ ...pick, more: pick.more.map((x) => (x.id === m.id ? { ...x, ...v } : x)) })} />
            </li>
          ))}
        </ul>
      )}
      <h3>내 살림 더하기</h3>
      <AddMore pick={pick} onPick={onPick} />
    </section>
  );
}
