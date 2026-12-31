import assert from 'node:assert/strict';
import { test } from 'node:test';
import { homeOf, solveHome } from '../src/lib/home.ts';
import { planner } from '../src/lib/data.ts';
import { basePick, itemsFor } from '../src/lib/start.ts';
import { calendar, dayOf, daysTo, dayText, isDay, toMeasure } from '../src/lib/visit.ts';

const list = ['천장 높이. 옷장이 200cm로 가장 높아요.', '냉장고 자리. 폭 56cm, 문 열 자리까지 앞뒤로 119cm가 필요해요.'];
const file = calendar({ date: '2027-01-31', name: '사당, 월세 60만 원', list, url: 'https://example.test/#r=seoul-dongjak&d=1000&m=60', id: 'x' });

test('날짜는 달과 해가 바뀌어도 맞게 센다', () => {
  assert.equal(daysTo('2027-01-03', '2026-12-31'), 3);
  assert.equal(daysTo('2026-12-31', '2026-12-31'), 0);
  assert.equal(daysTo('2027-02-28', '2027-03-01'), -1);
  assert.equal(dayText('2027-01-03'), '1월 3일');
  assert.equal(dayOf(new Date(2027, 0, 3, 0, 5)), '2027-01-03');
  assert.ok(isDay('2028-02-29'));
  for (const bad of ['2027-02-29', '2027-13-01', '1월 3일', '', null]) assert.ok(!isDay(bad), String(bad));
});

test('달력 파일은 하루 일정이고 한 줄이 75바이트를 넘지 않는다', () => {
  assert.match(file, /DTSTART;VALUE=DATE:20270131\r\nDTEND;VALUE=DATE:20270201\r\n/);
  for (const line of file.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
  const whole = file.replaceAll('\r\n ', '');
  assert.ok(whole.includes('SUMMARY:방 보러 가기\\, 사당\\, 월세 60만 원'));
  assert.ok(whole.includes('- 냉장고 자리. 폭 56cm\\, 문 열 자리까지'));
  assert.ok(whole.includes('URL:https://example.test/#r=seoul-dongjak&d=1000&m=60'));
});

test('잴 것은 지금 놓은 살림의 크기로 만들고 남은 살림도 알려 준다', () => {
  const items = itemsFor(basePick(planner), planner), home = homeOf(1, 'long', 15.3, planner.shares), s = solveHome(home, items), name = (id) => planner.items.find((i) => i.key === id)?.label ?? id;
  const got = toMeasure(home, items, s.placed, s.left, name), fridge = items.find((i) => i.id === 'fridge');
  assert.ok(got[0].startsWith('방 가로와 세로'));
  assert.ok(got.some((x) => x.startsWith('천장 높이')));
  assert.ok(got.some((x) => x.includes(`폭 ${Math.ceil(fridge.w)}cm`)));
  for (const id of s.left) assert.ok(got.some((x) => x.startsWith(`${name(id)} 자리. 그림에서는 못 찾았어요`)), id);
  for (const x of got) assert.match(x, /^[^.]+\. .+요\.$/, '항목마다 설명 한 줄이 있다');
  assert.ok(!got.join().includes('NaN') && !got.join().includes('undefined'));
});
