'use client';
import { changed } from '@/lib/changed.ts';
import type { PlannerData } from '@/lib/data.ts';
import { lastPicks, savedRooms, visitStore } from '@/lib/saved.ts';
import { countTook, tookSay, tookStore } from '@/lib/took.ts';
import { dayOf, daysTo, dayText } from '@/lib/visit.ts';

/** 다시 올 때 먼저 볼 것 네 가지. 처음 온 사람에게는 무엇을 남겨 둘 수 있는지 보여 준다. */
export function Again({ data, fresh, onOpen }: { data: PlannerData; fresh: string | null; onOpen: (tab: string, at: string) => void }) {
  const moved = changed(lastPicks.use(), data).length, visit = visitStore.use(), rooms = savedRooms.use().length;
  const n = visit && daysTo(visit.date, dayOf(new Date()));
  const took = countTook(tookStore.use(), data.livingSlugs);
  const all = [
    ...(moved ? [['지난번 살림', `순위 ${moved}개 바뀜`, 'picks', '#changed']] : fresh ? [['이번 주 순위', fresh, 'picks', '#weekly']] : []),
    ['방 보러 가는 날', n === null ? '날 정하기' : n > 0 ? `${dayText(visit!.date)}, ${n}일 뒤` : n === 0 ? '오늘이에요' : '크기 넣기', 'checks', '#visit'],
    ['담아 둔 방', rooms ? `${rooms}곳 비교하기` : '아직 없어요', 'rooms', '#rooms'],
  ];
  return <div className="again" role="group" aria-label="다시 올 때 볼 것">{all.map(([name, say, tab, at]) => <button key={tab} type="button" onClick={() => onOpen(tab, at)}><span>{name}</span><b>{say}</b></button>)}<a href="/ready"><span>자취 준비</span><b>{tookSay(took, data.livingSlugs.length)}</b></a></div>;
}
