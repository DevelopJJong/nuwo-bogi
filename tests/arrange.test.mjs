import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrange } from '../src/lib/arrange.ts';
import { planner } from '../src/lib/data.ts';
import { homeOf, judgeHome, solveHome } from '../src/lib/home.ts';
import { autoPlace } from '../src/lib/layout.ts';
import { roomOf } from '../src/lib/rooms.ts';
import { basePick, extraOf, haveIn, itemsFor, withHave } from '../src/lib/start.ts';

const pick = withHave(basePick(planner), haveIn(1), planner), items = itemsFor(pick, planner);

test('자리를 다시 잡아도 놓은 살림은 하나도 빠지지 않고 겹치거나 막히지 않는다', () => {
  for (const shape of ['box', 'long', 'ell']) for (const m2 of [15.3, 18, 24]) {
    const home = homeOf(1, shape, m2, planner.shares, false, extraOf(pick, planner)), s = solveHome(home, items);
    assert.equal(s.placed.length + s.left.length, items.length);
    assert.deepEqual(judgeHome(home, s.placed, items), [], `${shape} ${m2}`);
  }
});
test('넉넉한 방에서는 침대를 창 옆 구석에, 책상과 옷장을 이어서 놓는다', () => {
  const room = roomOf('box', 16), first = autoPlace(room, items), got = arrange(room, items, first.placed), at = (id) => got.find((p) => p.id === id);
  assert.equal(got.length, first.placed.length);
  const bed = at('bed'), desk = at('desk'), closet = at('wardrobe');
  assert.equal(bed.rect.y, 0);
  assert.ok(bed.rect.x === 0 || bed.rect.x + bed.rect.w === room.w);
  assert.equal(desk.turn, closet.turn);
});
test('침대가 없거나 맞는 자리가 없으면 받은 그대로 둔다', () => {
  const room = roomOf('box', 16), less = items.filter((i) => i.id !== 'bed'), placed = autoPlace(room, less).placed;
  assert.equal(arrange(room, less, placed), placed);
  assert.equal(arrange({ w: 90, h: 90 }, items, placed), placed);
});
