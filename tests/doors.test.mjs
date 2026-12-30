// 문이 어디까지 열리고 무엇에 걸리는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { planner } from '../src/lib/data.ts';
import { leavesOf, openings, worst } from '../src/lib/doors.ts';
import { homeOf, solveHome } from '../src/lib/home.ts';
import { body } from '../src/lib/layout.ts';
import { basePick, itemsFor } from '../src/lib/start.ts';

const home = { w: 400, h: 300, spaces: [{ id: 'r1', name: '방', x: 0, y: 0, room: { w: 400, h: 300 } }], wet: [], counter: null, doors: [] };
const closet = { id: 'wardrobe', w: 80, d: 50, h: 180, front: 50 }, bed = { id: 'bed', w: 200, d: 100, h: 40, front: 0 };
const put = (it, x, y, turn = 0) => ({ id: it.id, turn, zones: [], rect: body(it, x, y, turn) });

test('앞이 비어 있으면 끝까지 열린다', () => {
  assert.equal(worst(openings(home, [put(closet, 100, 0), put(bed, 100, 91)], [closet, bed]).wardrobe), null);
});
test('앞을 침대가 막으면 닿는 각도에서 멈춘다', () => {
  const o = worst(openings(home, [put(closet, 100, 0), put(bed, 100, 70)], [closet, bed]).wardrobe); // 문짝 40cm, 틈 20cm이면 30도
  assert.equal(o.by, 'bed');
  assert.ok(Math.abs(o.angle - 30) <= 2, String(o.angle));
});
test('네 방향 모두 같은 각도가 나온다', () => {
  const at = [[100, 0, 100, 70], [350, 100, 230, 100], [100, 250, 100, 130], [0, 100, 70, 100]];
  const got = at.map(([x, y, bx, by], turn) => worst(openings(home, [put(closet, x, y, turn), { id: 'bed', turn: 0, zones: [], rect: turn % 2 ? { x: bx, y: by, w: 100, h: 80 } : { x: bx, y: by, w: 80, h: 100 } }], [closet, bed]).wardrobe)?.angle);
  assert.ok(got.every((a) => a === got[0]) && got[0] > 25 && got[0] < 33, String(got));
});
test('벽에도 걸린다', () => {
  assert.equal(worst(openings(home, [put(closet, 100, 230)], [closet]).wardrobe).by, 'wall');
});
test('미닫이 붙박이장은 걸리지 않고, 여닫이로 바꾸면 걸린다', () => {
  const slide = { id: 'fix1', look: 'closet', w: 120, d: 60, h: 230, front: 50 }, swing = { ...slide, swing: true };
  assert.ok(leavesOf(slide).every((l) => l.slide));
  const near = put(bed, 100, 75);
  assert.equal(worst(openings(home, [put(slide, 100, 0), near], [slide, bed]).fix1), null);
  assert.equal(worst(openings(home, [put(swing, 100, 0), near], [swing, bed]).fix1).by, 'bed');
});
test('자동으로 놓은 방에서는 모든 문이 끝까지 열린다', () => {
  const items = itemsFor(basePick(planner), planner);
  for (const [k, m] of [[1, 16], [1, 22], [1, 30], [2, 42], [3, 70]]) {
    const h = homeOf(k, 'long', m, planner.shares), s = solveHome(h, items);
    for (const [id, o] of Object.entries(openings(h, s.placed, items))) assert.equal(worst(o), null, `${k} ${m} ${id} ${JSON.stringify(o)}`);
  }
});
