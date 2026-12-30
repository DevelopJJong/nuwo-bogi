import test from 'node:test';
import assert from 'node:assert/strict';
import { planner, region } from '../src/lib/data.ts';
import { dimsOf, homeFrom, homeOf, judgeHome, rectOf, solveHome, spaceOf, wallSpot } from '../src/lib/home.ts';
import { solve } from '../src/lib/solve.ts';
import { basePick, itemsFor } from '../src/lib/start.ts';

const { shares } = planner, pick = basePick(planner), items = itemsFor(pick, planner);
const m2 = (home) => (home.spaces.reduce((s, x) => s + x.room.w * x.room.h - (x.room.notch ? x.room.notch.w * x.room.notch.h : 0), 0) + home.wet.reduce((s, w) => s + w.w * w.h, 0)) / 1e4;
const inHome = (r, h) => r.x >= -1 && r.y >= -1 && r.x + r.w <= h.w + 1 && r.y + r.h <= h.h + 1;
const over = (a, b) => a.x + 1 < b.x + b.w && b.x + 1 < a.x + a.w && a.y + 1 < b.y + b.h && b.y + 1 < a.y + a.h;
const all = [[1, 15], [1, 19.8], [1, 30], [2, 34], [2, 42], [2, 50], [3, 51], [3, 60], [3, 84]].flatMap(([k, a]) => ['box', 'long', 'ell'].map((s) => [k, s, a]));

test('방, 주방, 화장실을 더하면 전용면적과 같고 서로 겹치지 않는다', () => {
  for (const [k, s, a] of all) {
    const h = homeOf(k, s, a, shares), name = `${k} ${s} ${a}`, cells = [...h.spaces.map((x) => ({ x: x.x, y: x.y, w: x.room.w, h: x.room.h })), ...h.wet];
    assert.ok(Math.abs(m2(h) - a) < a * 0.02, `${name}: ${m2(h)}`);
    assert.equal(h.spaces.length, k === 1 ? 1 : k + 1, name);
    assert.ok(h.wet.some((w) => w.id === 'bath') && h.counter, `${name}: 화장실과 싱크대`);
    for (const c of cells) assert.ok(c.w > 0 && c.h > 0 && inHome(c, h), name);
    cells.forEach((c, i) => cells.slice(i + 1).forEach((o) => assert.ok(!over(c, o), `${name}: ${JSON.stringify([c, o])}`)));
  }
});
test('자동으로 놓은 살림은 어느 집에서도 판정에 걸리지 않는다', () => {
  for (const [k, s, a] of all.filter(([k, s]) => k > 1 && s !== 'ell')) {
    const h = homeOf(k, s, a, shares), r = solveHome(h, items);
    assert.deepEqual(judgeHome(h, r.placed, items), [], `${k} ${s} ${a}`);
    assert.equal(r.placed.length + r.left.length, items.length);
  }
});
test('원룸은 방 하나만 볼 때와 같은 자리에 놓는다', () => {
  const h = homeOf(1, 'long', 19.8, shares), one = solve(h.spaces[0].room, items), r = solveHome(h, items);
  assert.deepEqual(r.left, one.left);
  assert.deepEqual(r.placed.map((p) => [p.id, p.rect.x - h.spaces[0].x, p.rect.y - h.spaces[0].y]), one.placed.map((p) => [p.id, p.rect.x, p.rect.y]));
});
test('붙박이장은 고른 자리에 있고 나머지 살림이 비켜 간다', () => {
  for (const [k, a] of [[1, 24], [2, 42], [3, 60]]) {
    const h = homeOf(k, 'box', a, shares), size = { w: 120, d: 60, front: 50 }, spot = wallSpot(h, { id: 'fix1', ...size }, []);
    const p = { ...pick, off: ['wardrobe'], fixed: [{ id: 'fix1', kind: 'closet', ...size, ...spot }] }, list = itemsFor(p, planner), r = solveHome(h, list);
    const it = r.placed.find((x) => x.id === 'fix1');
    assert.deepEqual([it.rect.x, it.rect.y, it.turn], [spot.x, spot.y, spot.turn], `${k}`);
    assert.deepEqual(judgeHome(h, r.placed, list), [], `${k}`);
    assert.ok(!r.left.includes('fix1') && !r.placed.some((x) => x.id === 'wardrobe'));
  }
});
test('직접 잰 살림과 목록에 없는 살림도 그 크기로 놓는다', () => {
  const p = { ...pick, off: ['sofa'], mine: { bed: { w: 100, d: 200, front: 0 } }, more: [{ id: 'my1', name: '화장대', w: 80, d: 40, front: 50 }] };
  const list = itemsFor(p, planner), r = solveHome(homeOf(2, 'box', 45, shares), list), of = (id) => { const { w, h } = r.placed.find((x) => x.id === id).rect; return [w, h].sort((a, b) => a - b); };
  assert.deepEqual(of('bed'), [100, 200]); assert.deepEqual(of('my1'), [40, 80]);
});
test('싱크대나 화장실 문 앞을 막으면 알려 준다', () => {
  const h = homeOf(2, 'box', 42, shares), c = rectOf(h, [], 'sink'), living = h.spaces.at(-1);
  const at = (id, x, y) => { const it = items.find((i) => i.id === id); return { id, turn: 0, zones: [], rect: { x, y, w: it.w, h: it.d } }; };
  const ids = (p) => judgeHome(h, [p], items).filter((i) => i.kind === 'front').map((i) => i.ids[0]);
  const sofa = at('sofa', c.x, c.y - 90);
  assert.equal(spaceOf(h, sofa.rect).id, 'living');
  assert.ok(ids(sofa).includes('sink'));
  assert.ok(ids(at('fridge', living.x + living.room.w - 56, living.y + 5)).includes('to-bath'));
});
test('직접 잰 크기로 그린 집은 잰 값과 같다', () => {
  for (const k of [1, 2, 3]) {
    const d = dimsOf(k, 'box', [0, 22, 42, 66][k], shares), h = homeFrom(d);
    d.rooms.forEach((r, i) => assert.deepEqual([h.spaces[i].room.w, h.spaces[i].room.h], [r.w, r.h]));
    if (k > 1) assert.deepEqual([h.spaces.at(-1).room.w, h.spaces.at(-1).room.h], [d.living.w, d.living.h]);
  }
});
test('계약이 있는 모든 지역에서 처음 값으로 열린다', () => {
  for (const s of planner.sidos) assert.ok(region(s.first).cells, s.name);
  assert.ok(planner.regions.length > 200 && planner.sidos.length === 16);
});
test('싱크대 앞에 비우는 자리는 기준값 파일과 같다', () => {
  const h = homeOf(2, 'box', 42, shares), s = h.spaces.at(-1).room.fixed.find((f) => f.id === 'sink');
  assert.equal(s.zones[0].h, planner.fixtures.sink.front);
});
