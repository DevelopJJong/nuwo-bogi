// 방 보러 가는 날. 놓아 본 그림에서 그날 잴 것을 뽑고, 달력에 넣을 파일을 만든다.
import { isSplit, roomsOf, type Home } from './home.ts';
import type { Item, Placed } from './layout.ts';
import { josa } from './words.ts';

const m = (cm: number) => `${(cm / 100).toFixed(1)}m`;
const DOORS = ['washer', 'fridge', 'wardrobe'];

/** 그날 재거나 볼 것. 숫자는 지금 놓은 살림의 실제 크기에서 온다. */
export function toMeasure(home: Home, items: Item[], placed: Placed[], left: string[], label: (id: string) => string): string[] {
  const rooms = roomsOf(home), one = rooms.length === 1, mine = items.filter((i) => !i.pin), on = mine.filter((i) => placed.some((p) => p.id === i.id));
  const top = on.filter((i) => i.h && !i.rough).sort((a, b) => b.h! - a.h!)[0];
  return [
    one ? `방 가로와 세로. 그림은 ${m(rooms[0].room.w)}, ${m(rooms[0].room.h)}로 그렸어요.` : `${isSplit(home) ? '방과 주방' : '방마다'} 가로와 세로. 그림에서 가장 큰 방은 ${m(Math.max(...rooms.map((r) => r.room.w)))} 폭이에요.`,
    ...(top ? [`천장 높이. ${josa(label(top.id), '이/가')} ${top.h}cm로 가장 높아요.`] : []),
    ...on.filter((i) => DOORS.includes(i.id)).map((i) => `${label(i.id)} 자리. 폭 ${Math.ceil(i.w)}cm, 문 열 자리까지 앞뒤로 ${Math.ceil(i.d + i.front)}cm가 필요해요.`),
    ...mine.filter((i) => left.includes(i.id)).map((i) => `${label(i.id)} 자리. 그림에서는 못 찾았어요. 폭 ${Math.ceil(i.w)}cm, 앞 공간까지 앞뒤로 ${Math.ceil(i.d + i.front)}cm가 되는 곳이 있는지 보세요.`),
    '이미 있는 것과 그 자리. 붙박이장이나 세탁기가 있으면 방 설정에 똑같이 넣어 보세요.',
  ];
}

const DAY = 864e5, at = (date: string) => { const [y, mo, d] = date.split('-').map(Number); return Date.UTC(y, mo - 1, d); };
export const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(at(v)).toISOString().slice(0, 10) === v;
export const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const daysTo = (date: string, today: string) => Math.round((at(date) - at(today)) / DAY);
export const dayText = (date: string) => `${+date.slice(5, 7)}월 ${+date.slice(8)}일`;

const safe = (s: string) => s.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
/** 달력 파일은 한 줄이 75바이트를 넘지 않아야 한다. 한글을 가운데서 자르지 않는다. */
function fold(line: string) {
  const out: string[] = [], size = (c: string) => new TextEncoder().encode(c).length;
  let now = '', n = 0;
  for (const c of line) { const s = size(c); if (n + s > 73) { out.push(now); now = ' '; n = 1; } now += c; n += s; }
  return [...out, now].join('\r\n');
}
export function calendar({ date, name, list, url, id }: { date: string; name: string; list: string[]; url: string; id: string }) {
  const day = (d: string) => d.replaceAll('-', ''), next = new Date(at(date) + DAY).toISOString().slice(0, 10);
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//nuwo-bogi//KO', 'BEGIN:VEVENT', `UID:${id}@nuwo-bogi`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART;VALUE=DATE:${day(date)}`, `DTEND;VALUE=DATE:${day(next)}`, `SUMMARY:${safe(`방 보러 가기, ${name}`)}`,
    `DESCRIPTION:${safe(['줄자를 챙겨서 재 보세요.', ...list.map((x) => `- ${x}`), '', '잰 크기로 놓아 보기', url].join('\n'))}`, `URL:${url}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
}
