import test from 'node:test';
import assert from 'node:assert/strict';
import { planner } from '../src/lib/data.ts';
import { floorArea, homeFrom, homeOf, isSplit, judgeHome, kindOf, solveHome, spaceOf, dimsOf } from '../src/lib/home.ts';
import { decode, encode } from '../src/lib/share.ts';
import { basePick, itemsFor } from '../src/lib/start.ts';
import { entrance, groundOf, pathTo } from '../src/lib/walk.ts';

const { shares, balcony: { deep }, built } = planner, pick = basePick(planner), items = itemsFor(pick, planner), small = itemsFor({ ...pick, off: ['sofa'] }, planner);
const cases = [[1, 'long', 19.8, false], [1, 'box', 25, false], [1, 'ell', 25, false], [1, 'box', 26, true], [2, 'box', 42, false], [3, 'long', 60, false]];
const make = ([k, s, a, split], extra) => homeOf(k, s, a, shares, split, extra);

test('베란다를 붙여도 방 크기와 방 개수는 그대로다', () => {
  for (const c of cases) {
    const a = make(c), b = make(c, { balcony: deep, built: 0 });
    assert.equal(floorArea(b), floorArea(a), `${c}`); assert.equal(kindOf(b), kindOf(a)); assert.equal(isSplit(b), isSplit(a));
    assert.equal(b.h, a.h + deep); assert.equal(b.spaces.at(-1).room.h, deep);
  }
});
test('세탁건조기는 베란다부터 놓고, 자동으로 놓은 살림은 걸리지 않는다', () => {
  for (const c of cases) {
    const h = make(c, { balcony: deep, built: 0 }), r = solveHome(h, small), w = r.placed.find((p) => p.id === 'washer');
    assert.equal(w && spaceOf(h, w.rect).id, 'balcony', `${c}`);
    assert.deepEqual(judgeHome(h, r.placed, small), [], `${c}`);
    for (const p of r.placed) if (p.id !== 'washer') assert.notEqual(spaceOf(h, p.rect).id, 'balcony', p.id);
  }
});
test('베란다가 있어도 현관에서 걸어 들어가고, 베란다까지 걸어 나간다', () => {
  for (const c of cases) {
    const h = make(c, { balcony: deep, built: 0 }), { placed } = solveHome(h, small), g = groundOf(h, placed), e = entrance(h, g, { x: 0, y: 0, w: h.w, h: h.h }, placed);
    const out = h.spaces.at(-1), way = pathTo(g, e.spot, { x: out.x + 40, y: out.y + deep - 40 }).at(-1);
    assert.ok(way && way.y < out.y + deep, `${c}: 베란다까지 ${JSON.stringify(way)}`);
    assert.ok(e, `${c}`); assert.notEqual(spaceOf(h, { x: e.spot.x, y: e.spot.y, w: 0, h: 0 }).id, 'balcony');
  }
});
test('세탁기가 든 싱크대는 정한 길이만큼 들어가고 전용면적은 그대로다', () => {
  for (const c of cases) {
    const a = make(c), b = make(c, { balcony: 0, built: built.counter }), sum = (h) => h.wet.reduce((s, w) => s + w.w * w.h, 0);
    assert.ok(b.built && Math.max(b.counter.w, b.counter.h) >= built.w + 45, `${c}: ${JSON.stringify(b.counter)}`);
    assert.ok(Math.abs(sum(a) - sum(b)) < 200, `${c}`); assert.equal(floorArea(b) <= floorArea(a), true);
  }
});
test('베란다와 싱크대 아래 세탁기를 주소로 보낸다', () => {
  const p = { ...pick, balcony: 150, built: true, off: ['washer'] }, slug = planner.regions[0].slug;
  const got = decode(encode({ slug, pick: p, at: null }, planner), pick, planner);
  assert.equal(got.pick.balcony, 150); assert.equal(got.pick.built, true); assert.deepEqual(got.pick.off, ['washer']);
  assert.equal(decode(`r=${slug}&b=9999`, pick, planner).pick.balcony, 0);
  assert.equal(homeFrom(dimsOf(1, 'box', 22, shares), false, { balcony: 150, built: 0 }).spaces.at(-1).room.h, 150);
});
test('작은 방에서도 문제없다고 하면 베란다까지 걸어 나갈 수 있다', () => {
  const every = planner.extras.map((e) => e.key), list = [[[1, 'long', 15, false], []], ...every.map((x) => [[1, 'box', 17, false], [x]]), [[1, 'box', 14, false], every], [[1, 'box', 20, false], every], ...cases.map((c) => [c, []])];
  for (const [c, extras] of list) {
    const h = make(c, { balcony: deep, built: 0 }), all = itemsFor({ ...pick, extras }, planner), { placed } = solveHome(h, all), g = groundOf(h, placed), e = entrance(h, g, { x: 0, y: 0, w: h.w, h: h.h }, placed);
    if (judgeHome(h, placed, all).length) continue;
    const out = h.spaces.at(-1), way = pathTo(g, e.spot, { x: out.x + 40, y: out.y + deep - 40 }).at(-1);
    assert.ok(way && way.y < out.y + deep, `${c} ${extras}: ${JSON.stringify(way)}`);
  }
});
