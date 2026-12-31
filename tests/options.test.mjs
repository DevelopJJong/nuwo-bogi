// 방에 있는 옵션, 냉장고 자리, 에어컨, 새로 넣은 가구
import test from 'node:test';
import assert from 'node:assert/strict';
import { airconSpot } from '../src/lib/aircon.ts';
import { planner, region } from '../src/lib/data.ts';
import { homeOf, inNook, judgeHome, solveHome, spaceOf } from '../src/lib/home.ts';
import { decode, encode } from '../src/lib/share.ts';
import { basePick, extraOf, haveIn, isFirst, itemsFor, withBuilt, withHave } from '../src/lib/start.ts';

const { shares } = planner, base = basePick(planner), items = itemsFor(base, planner), extra = extraOf(base, planner);
const homes = [[1, false, [15, 18, 20, 22, 26, 30]], [1, true, [18, 22, 28]], [2, false, [36, 45, 55]], [3, false, [62, 75]]].flatMap(([k, split, list]) => ['long', 'box', 'ell'].flatMap((s) => list.map((a) => [`${k}${split ? ' 분리형' : ''} ${s} ${a}`, homeOf(k, s, a, shares, split, { ...extra, built: k === 3 ? 0 : extra.built })])));
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test('처음에는 싱크대 아래 세탁기와 에어컨이 있는 방으로 시작하고, 세탁건조기는 사지 않는다', () => {
  assert.ok(base.built && base.ac && !base.have.length);
  assert.ok(!items.some((i) => i.id === 'washer'));
  assert.ok(itemsFor(withBuilt(base, false), planner).some((i) => i.id === 'washer'));
});
test('어느 집이든 자동으로 놓은 살림은 걸리지 않는다', () => {
  for (const [name, h] of homes) assert.deepEqual(judgeHome(h, solveHome(h, items).placed, items), [], name);
});
test('주방에 냉장고 자리가 있으면 냉장고를 거기에 두고, 치수는 그대로다', () => {
  const fridge = items.find((i) => i.id === 'fridge'), some = homes.filter(([, h]) => h.spaces.some((s) => s.id === 'nook') && inNook(h, fridge));
  assert.ok(some.length > 0);
  for (const [name, h] of some) {
    const p = solveHome(h, items).placed.find((x) => x.id === 'fridge');
    assert.equal(spaceOf(h, p.rect).id, 'nook', name);
    assert.deepEqual([p.rect.w, p.rect.h].sort(), [fridge.w, fridge.d].sort(), name);
  }
});
test('에어컨은 방 1의 벽에 붙고 문과 키 큰 살림을 피한다. 살림 자리는 바뀌지 않는다', () => {
  let found = 0;
  for (const [name, h] of homes) {
    const { placed } = solveHome(h, items), at = airconSpot(h, placed, items, planner.aircon, planner.ceiling);
    if (!at) continue;
    found++;
    const s = h.spaces[0], r = at.rect;
    assert.ok(r.x >= s.x && r.y >= s.y && r.x + r.w <= s.x + s.room.w && r.y + r.h <= s.y + s.room.h, name);
    assert.ok(at.turn === 0 ? r.y === s.y : at.turn === 1 ? r.x + r.w === s.x + s.room.w : r.x === s.x, name);
    for (const p of placed) if ((items.find((i) => i.id === p.id).h ?? 0) > planner.ceiling - 40) assert.ok(!hit(p.rect, r), `${name} ${p.id}`);
  }
  assert.ok(found >= homes.length * 0.9, `${found}/${homes.length}`);
});
test('옵션을 끄고 켠 것과 직접 고친 크기가 주소로 그대로 간다', () => {
  const r = region('seoul-dongjak');
  const pick = { ...withBuilt(base, false), ac: false, have: ['fridge', 'wardrobe'], mine: { fridge: { w: 60, d: 65, h: 170, front: 60 }, wardrobe: { w: 90, d: 60, h: 200, front: 50 } } };
  const back = decode(encode({ slug: r.slug, pick, at: null }, planner), base, planner).pick;
  for (const k of ['ac', 'built', 'have', 'mine', 'off']) assert.deepEqual(back[k], pick[k], k);
});
test('더 놓아 보는 가구는 모두 크기가 있고, 질문이 있으면 GenRank 주소와 답변 수가 있다', () => {
  assert.ok(['hanger', 'drawer', 'gap'].every((k) => planner.extras.find((e) => e.key === k)?.ask));
  for (const e of planner.extras) {
    assert.ok(e.place.w > 0 && e.place.d > 0 && e.place.h > 0, e.key);
    if (e.ask) assert.ok(e.ask.url.startsWith('https://www.genrank.com/') && e.ask.answers > 0 && e.ask.top.length > 0, e.key);
  }
});
test('원룸은 옷장과 책상이 원래 있는 것으로 시작하고, 끄면 꺼진 채로 주소에 남는다', () => {
  const pick = withHave(base, haveIn(1), planner), slug = 'seoul-dongjak', go = (p) => decode(encode({ slug, pick: p, at: null }, planner), base, planner).pick;
  assert.deepEqual(pick.have, ['wardrobe', 'desk']);
  assert.ok(isFirst(pick, planner)); // 크기가 그대로면 좁은 방 건수를 그대로 쓸 수 있다
  assert.equal(itemsFor(pick, planner).find((i) => i.id === 'wardrobe').look, 'closet');
  assert.ok(!encode({ slug, pick, at: null }, planner).includes('have'));
  assert.deepEqual(go(pick), pick);
  assert.deepEqual(go(base).have, []);
  assert.deepEqual(go(withHave(pick, ['desk'], planner)).have, ['desk']);
});
test('예전 주소로 열어도 원룸과 투룸은 싱크대 아래 세탁기가 있고 세탁건조기는 따로 나오지 않는다', () => {
  for (const [k, on] of [['', true], ['&sp=1', true], ['&k=2', true], ['&k=3', false]]) {
    const { pick } = decode(`r=seoul-dongjak&d=1000&m=60&s=box${k}`, base, planner);
    assert.equal(pick.built, on, k);
    assert.equal(itemsFor(pick, planner).some((i) => i.id === 'washer'), !on, k);
  }
  assert.equal(decode('r=seoul-dongjak&d=1000&m=60&s=box&bw=0', base, planner).pick.built, false);
});
