import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { candidates, firstSet, toItem, ITEMS } from '../src/lib/furnish.ts';
import { autoPlace } from '../src/lib/layout.ts';
import { judge } from '../src/lib/judge.ts';

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const sizes = read('data/sizes.json'), rules = read('data/assumptions.json');
const latest = readdirSync(new URL('../data/weeks/', import.meta.url)).sort().at(-1);
const week = read(`data/weeks/${latest}`);

test('크기마다 출처 주소와 확인한 날짜가 있고 값이 말이 된다', () => {
  for (const p of sizes.products) {
    assert.match(p.source, /^https:\/\//, p.name); assert.match(p.checked, /^\d{4}-\d\d-\d\d$/, p.name);
    assert.ok(['제조사', '판매처'].includes(p.sourceBy), p.name); assert.ok(p.item in ITEMS, p.name);
    assert.ok(p.w >= 300 && p.w <= 2600 && p.d >= 200 && p.d <= 2300, `${p.name} ${p.w}x${p.d}`);
    if (p.open) assert.ok(p.open > p.d, p.name);
  }
  const keys = sizes.products.map((p) => p.item + p.id);
  assert.equal(new Set(keys).size, keys.length, '같은 제품이 두 번');
  for (const p of sizes.pending) assert.ok(!keys.includes(p.item + p.id), `${p.name}: 확인한 것과 확인 전에 모두 있음`);
});
test('상위 3위는 크기를 알거나, 모른다고 적혀 있다', () => {
  for (const item of Object.keys(ITEMS)) for (const c of candidates(item, week, sizes).slice(0, 3))
    assert.ok(c.size || sizes.pending.some((p) => p.item === item && p.id === c.id), `${item} ${c.rank}위 ${c.name}`);
});
test('크기를 모르는 제품은 배치에 넣지 않는다', () => {
  const none = firstSet(week, { products: [], pending: [] }, rules);
  assert.deepEqual(none, []);
  for (const s of firstSet(week, sizes, rules)) assert.ok(s.size && !s.size.onTop);
});
test('cm로 바꿀 때 실제보다 작아지지 않고, 문 여는 자리가 들어간다', () => {
  assert.deepEqual(toItem('fridge', { w: 555, d: 637, h: 1445 }, rules), { id: 'fridge', w: 56, d: 64, h: 145, front: 56 });
  assert.deepEqual(toItem('washer', { w: 686, d: 875, h: 1110, open: 1430 }, rules), { id: 'washer', w: 69, d: 88, h: 111, front: 56 });
});
test('화면에 적을 넓이의 방에 실제로 다 놓인다', () => {
  const { fit } = week, list = firstSet(week, sizes, rules).filter((s) => s.item !== 'washer').map((s) => s.place); // 세탁기는 싱크대 아래에 있다고 본다
  for (const [spec, items] of [[fit, list], [fit.drop, list.filter((i) => i.id !== fit.drop.item)]]) {
    const { room, floor } = spec, r = autoPlace(room, items, { passes: 4, limit: 3000 });
    assert.ok(Math.abs((room.w * room.h) / 1e4 - floor) < 0.02, `${room.w}x${room.h} ${floor}`);
    assert.equal(r.all, true);
    assert.deepEqual(judge(room, r.placed, items), []);
    assert.equal(spec.need, Math.round((floor + rules.bathKitchenEntry_m2) * 100) / 100);
  }
  assert.ok(fit.drop.floor < fit.floor && fit.drop.tooSmall < fit.tooSmall);
});
test('공개할 결과 파일에 답변 원문이 없다', () => {
  assert.doesNotMatch(JSON.stringify(week), /response_text|"responses"/);
  for (const q of Object.values(week.items)) assert.ok(q.url.startsWith('https://www.genrank.com/ko-kr/q/') && q.top.length <= 5);
});
