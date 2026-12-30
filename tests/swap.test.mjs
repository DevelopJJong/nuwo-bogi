import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planner, region } from '../src/lib/data.ts';
import { dimsOf, solveHome } from '../src/lib/home.ts';
import { homeFor, itemsFor, startOf } from '../src/lib/start.ts';
import { altsFor, findSwaps } from '../src/lib/swap.ts';

const here = region('seoul-gwanak'), { pick, view } = startOf(planner, here);

test('바꾸면 들어간다고 권한 제품은 바꿨을 때 정말 들어간다', () => {
  assert.ok(view.left.length, '기본 방에는 못 놓은 살림이 있다');
  let shown = 0;
  const own1 = (w, h) => ({ rooms: [{ w, h }], living: { w: 300, h: 250 }, bath: { w: 180, h: 140 }, sink: 90 });
  for (const [kind, own] of [[1, null], [1, own1(360, 300)], [1, own1(300, 280)], [1, own1(380, 285)], [1, own1(330, 330)], [2, dimsOf(2, 'long', 34, planner.shares)]]) {
    const p = { ...pick, kind, own }, { home } = homeFor(here, p, planner), items = itemsFor(p, planner), { left } = solveHome(home, items);
    for (const s of findSwaps(home, items, left, altsFor(p, planner))) {
      shown++;
      const after = { ...p, chosen: { ...p.chosen, ...Object.fromEntries(s.changes.map((c) => [c.key, c.to])) } };
      const got = solveHome(home, itemsFor(after, planner));
      for (const id of s.gets) assert.ok(!got.left.includes(id), `${JSON.stringify(own)}에서 ${id}`);
      assert.ok(got.left.length < left.length);
    }
  }
  assert.ok(shown, '권한 제품이 하나는 있어야 이 테스트가 뜻이 있다');
});

test('다 들어가거나 바꿀 제품이 없으면 권하지 않는다', () => {
  assert.deepEqual(findSwaps(view.home, view.items, [], altsFor(pick, planner)), []);
  assert.deepEqual(findSwaps(view.home, view.items, view.left, []), []);
});
