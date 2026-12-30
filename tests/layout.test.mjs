import test from 'node:test';
import assert from 'node:assert/strict';
import { autoPlace, hit, inside, doorZone, reachable } from '../src/lib/layout.ts';

// 배치 규칙만 보는 시험이라 순위와 상관없는 고정 크기를 쓴다.
const items = [
  { id: 'bed', w: 120, d: 215, front: 0, side: 50 }, { id: 'fridge', w: 56, d: 64, front: 56 }, { id: 'washer', w: 69, d: 88, front: 56 },
  { id: 'tv', w: 63, d: 40, front: 0 }, { id: 'wardrobe', w: 79, d: 55, front: 50 }, { id: 'desk', w: 120, d: 60, front: 70 }, { id: 'sofa', w: 160, d: 78, front: 45 },
];

function check(room, placed) {
  for (const p of placed) {
    assert.ok(inside(p.rect, room), `${p.id} 방 밖`);
    assert.ok(!hit(p.rect, doorZone(room)), `${p.id} 방문 앞을 막음`);
    for (const z of p.zones) {
      assert.ok(inside(z, room), `${p.id} 앞 공간이 방 밖`);
      for (const q of placed) if (q !== p) assert.ok(!hit(z, q.rect), `${q.id}가 ${p.id} 앞을 막음`);
    }
    for (const q of placed) if (q !== p) assert.ok(!hit(p.rect, q.rect), `${p.id}와 ${q.id} 겹침`);
  }
  assert.ok(reachable(room, placed), '걸어갈 길이 없음');
}

test('넓은 방에는 일곱 가지가 다 들어가고 규칙을 지킨다', () => {
  for (const room of [{ w: 360, h: 420 }, { w: 280, h: 540 }, { w: 420, h: 440, notch: { w: 140, h: 160 } }]) {
    const r = autoPlace(room, items);
    assert.equal(r.all, true); assert.deepEqual(r.missing, []); check(room, r.placed);
  }
});
test('좁은 방에서는 놓인 것만 돌려주고, 빠진 것을 알려 준다', () => {
  const room = { w: 220, h: 300 };
  const r = autoPlace(room, items);
  assert.equal(r.all, false);
  assert.equal(r.placed.length + r.missing.length, items.length);
  check(room, r.placed);
});
test('살림보다 작은 방에는 아무것도 놓지 않는다', () => {
  assert.deepEqual(autoPlace({ w: 90, h: 90 }, items).placed, []);
});
test('같은 방, 같은 살림이면 결과가 늘 같다', () => {
  const room = { w: 268, h: 401 };
  assert.deepEqual(autoPlace(room, items), autoPlace(room, items));
});
test('다 놓이는 방에는 하나를 빼도 다 놓인다', () => {
  for (const room of [{ w: 443, h: 233 }, { w: 402, h: 281 }, { w: 360, h: 330 }]) {
    const all = autoPlace(room, items);
    assert.equal(all.all, true, `${room.w}x${room.h}`); check(room, all.placed);
    for (const it of items) assert.equal(autoPlace(room, items.filter((i) => i !== it)).all, true, `${room.w}x${room.h}에서 ${it.id}를 뺐을 때`);
  }
});
test('폭이 정확히 50cm인 길은 지나갈 수 있고, 49cm는 못 지나간다', () => {
  const at = (gap) => [
    { id: 'wall', turn: 0, zones: [], rect: { x: 0, y: 100, w: 200 - gap, h: 20 } },
    { id: 'desk', turn: 0, zones: [{ x: 0, y: 40, w: 100, h: 40 }], rect: { x: 0, y: 0, w: 100, h: 40 } },
  ];
  assert.equal(reachable({ w: 200, h: 300 }, at(50)), true);
  assert.equal(reachable({ w: 200, h: 300 }, at(49)), false);
});
