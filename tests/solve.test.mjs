import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { firstSet } from '../src/lib/furnish.ts';
import { floorSpot, judge, zonesOf } from '../src/lib/judge.ts';
import { roomOf, SHAPES } from '../src/lib/rooms.ts';
import { area, hit, inside } from '../src/lib/layout.ts';
import { keepPlaces, solve } from '../src/lib/solve.ts';

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const rules = read('data/assumptions.json'), sizes = read('data/sizes.json'), rent = read('data/rent.json');
const week = read(`data/weeks/${readdirSync(new URL('../data/weeks/', import.meta.url)).sort().at(-1)}`);
const items = firstSet(week, sizes, rules).map((s) => s.place);
const extras = Object.entries(rules.extras).map(([id, e]) => ({ id, w: e.w, d: e.d, front: e.front }));

test('방 모양을 바꿔도 넓이는 같다', () => {
  for (const s of Object.keys(SHAPES)) for (const m2 of [7, 11.3, 20.4, 36]) assert.ok(Math.abs(area(roomOf(s, m2)) - m2) < 0.1, `${s} ${m2}`);
});
test('조건마다 센 좁은 방을 더하면 첫 화면 문장의 숫자와 같다', () => {
  const k = `${week.rent.budget.deposit}-${week.rent.budget.monthly}`, seoul = Object.entries(rent.cells).filter(([s]) => s.startsWith('seoul-')).map(([, c]) => c), sum = (i) => seoul.reduce((s, c) => s + (c[k] ?? []).reduce((a, x) => a + x[i], 0), 0);
  assert.equal(seoul.length, 25); assert.equal(sum(0), week.rent.count); assert.equal(sum(2), week.fit.tooSmall);
  const [one, two] = [rules.homes[1].to_m2, rules.homes[2].to_m2];
  for (const c of Object.values(rent.cells)) for (const kinds of Object.values(c)) kinds.forEach(([n, m, s], i) => {
    assert.ok(s <= n); if (i) assert.equal(s, 0); else if (n && m < week.fit.need) assert.ok(s >= n / 2);
    if (n) assert.ok(i === 0 ? m <= one : i === 1 ? m >= one && m <= two : m >= two, `${i} ${m}`);
  });
});
test('고를 수 있는 가장 작은 방에서도 멈추지 않고 답한다', () => {
  const m2 = Math.min(...Object.values(rent.cells).flatMap((c) => Object.values(c)).map((c) => c[0]).filter((c) => c[0]).map((c) => c[1])) - rules.bathKitchenEntry_m2;
  for (const s of Object.keys(SHAPES)) { const r = solve(roomOf(s, m2), items); assert.equal(r.placed.length + r.left.length, items.length); }
  assert.deepEqual(solve(roomOf('box', 10), []), { placed: [], left: [] });
});

const room = { w: 400, h: 300 };
const at = (id, x, y, turn = 0) => { const it = items.find((i) => i.id === id); return { id, turn, zones: [], rect: { x, y, w: turn % 2 ? it.d : it.w, h: turn % 2 ? it.w : it.d } }; };
const kinds = (placed) => judge(room, placed, items).map((i) => `${i.kind}:${i.ids[0]}`);
test('겹침, 벽 넘음, 방문 앞, 막힌 문을 찾아낸다', () => {
  assert.deepEqual(kinds([at('tv', 200, 0)]), []);
  assert.ok(judge(room, [at('tv', 200, 0), at('desk', 180, 0)], items).some((i) => i.kind === 'overlap' && i.ids.includes('tv') && i.ids.includes('desk')));
  assert.ok(kinds([at('tv', 380, 0)]).includes('wall:tv'));
  assert.ok(kinds([at('tv', 10, 250)]).includes('door:tv'));
  assert.ok(judge(room, [at('fridge', 200, 0), at('tv', 200, 80)], items).some((i) => i.kind === 'front' && i.ids[0] === 'fridge' && i.ids.includes('tv')));
  assert.ok(kinds([at('fridge', 200, 236)]).includes('front:fridge'), '벽을 보고 열리는 문');
});
test('침대 옆은 한쪽만 비어 있으면 된다', () => {
  const bed = items.find((i) => i.id === 'bed');
  const one = [at('bed', 100, 0), { ...at('tv', 100 + bed.w, 0) }];
  assert.ok(!kinds(one).includes('side:bed'));
  assert.ok(kinds([...one, { ...at('desk', 50, 0, 3) }]).some((k) => k === 'side:bed' || k === 'overlap:bed'));
  assert.ok(zonesOf(one[0], bed, room, one).length);
});
test('바닥에 눕는 자리는 살림과 겹치지 않고 방 안에 있다', () => {
  const placed = solve(roomOf('box', 18), items).placed, big = roomOf('box', 18), r = floorSpot(big, placed, 170);
  assert.ok(r); assert.ok(inside(r.rect ?? r, big)); for (const p of placed) assert.ok(!hit(r.rect ?? r, p.rect), p.id);
  assert.equal(floorSpot({ w: 120, h: 120 }, [], 170), null);
});
test('살림을 바꿔도 손으로 옮긴 나머지 자리는 그대로다', () => {
  const before = solve(roomOf('box', 18), items), next = keepPlaces(before, [...items.filter((i) => i.id !== 'desk'), extras[0]]);
  assert.deepEqual(next.left, [extras[0].id]);
  for (const p of next.placed) { const b = before.placed.find((x) => x.id === p.id); assert.deepEqual([p.rect.x, p.rect.y], [b.rect.x, b.rect.y]); }
});
