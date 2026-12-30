// 3D 그림이 쓰는 벽, 높이, 주소
import test from 'node:test';
import assert from 'node:assert/strict';
import { planner, items, sizes } from '../src/lib/data.ts';
import { homeOf } from '../src/lib/home.ts';
import { decode, encode } from '../src/lib/share.ts';
import { basePick, itemsFor, tooTall } from '../src/lib/start.ts';
import { bathSpots, THICK, wallsOf, zonesOfHome } from '../src/lib/walls.ts';

const homes = [...[1, 2, 3].flatMap((k) => ['box', 'long', 'ell'].flatMap((s) => (k > 1 && s === 'ell' ? [] : [14, 20, 28, 45, 70].map((m) => [`${k} ${s} ${m}`, homeOf(k, s, m, planner.shares)])))), ...["box", "long"].flatMap((s) => [14, 20, 28, 33].map((m) => [`분리형 ${s} ${m}`, homeOf(1, s, m, planner.shares, true)]))];

test('바깥벽은 방 안으로 들어오지 않고, 안쪽 벽은 양쪽에 방이 있다', () => {
  for (const [name, h] of homes) {
    const zones = zonesOfHome(h);
    for (const w of wallsOf(h)) {
      assert.ok(w.low || w.high, name);
      if (w.low && w.high) continue;
      const x = w.x + w.w / 2, y = w.y + w.h / 2;
      assert.ok(!zones.some((z) => x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h && !(z.notch && x > z.x + z.w - z.notch.w && y < z.y + z.notch.h)), `${name} ${JSON.stringify(w)}`);
    }
  }
});
test('벽이 끊긴 자리는 문과 길이가 같다', () => {
  for (const [name, h] of homes) {
    const walls = wallsOf(h), len = (l) => Math.round(l.reduce((s, w) => s + (w.down ? w.h : w.w), 0));
    assert.equal(walls.filter((w) => w.door === 'out').length, 1, name);
    assert.ok(Math.abs(len(walls.filter((w) => w.door)) - h.doors.reduce((s, d) => s + d.len, 0)) <= 6, name);
    for (const w of walls) assert.ok(Math.min(w.w, w.h) <= THICK + 0.01, name);
  }
});
test('변기와 세면대는 화장실 문 앞을 막지 않는다', () => {
  for (const [name, h] of homes) {
    const b = h.wet.find((w) => w.id === 'bath'), { toilet, basin } = bathSpots(b, h);
    for (const s of [toilet, basin].filter(Boolean)) for (const d of h.doors.filter((x) => !x.out && !x.swing && x.len <= 70)) {
      const [x, y] = d.down ? [d.x + 14, d.y + d.len / 2] : [d.x + d.len / 2, d.y - 14];
      assert.ok(Math.hypot(s.x - x, s.y - y) > 26, `${name} ${JSON.stringify([s, d])}`);
      assert.ok(s.x > b.x && s.x < b.x + b.w && s.y > b.y && s.y < b.y + b.h, name);
    }
  }
});
test('살림 높이는 크기표에서 오고, 모르면 어림이라고 표시한다', () => {
  for (const i of items) for (const c of i.choices) {
    if (!c.place) continue;
    const s = sizes.products.find((p) => p.item === i.key && p.id === c.id);
    assert.ok(c.place.h > 0, c.name);
    assert.equal(!!c.place.rough, !s.h, c.name);
    if (s.h) assert.equal(c.place.h, Math.ceil(s.h / 10), c.name);
  }
});
test('천장보다 높은 살림을 찾고, 붙박이는 빼고 본다', () => {
  const base = basePick(planner), pick = { ...base, fixed: [{ id: 'fix1', kind: 'closet', w: 120, d: 60, front: 50, x: 0, y: 0, turn: 0 }] }, list = itemsFor(pick, planner);
  assert.deepEqual(tooTall(list, 230), []);
  assert.deepEqual(tooTall(list, 150).map((i) => i.id), ['wardrobe']);
});
test('높이와 천장이 주소에 담겼다가 그대로 돌아온다', () => {
  const base = basePick(planner), slug = planner.regions[0].slug;
  const pick = { ...base, ceiling: 214, mine: { bed: { w: 100, d: 200, front: 0, h: 42 } }, more: [{ id: 'my1', name: '피아노', w: 140, d: 60, front: 60, h: 120 }], fixed: [{ id: 'fix1', kind: 'closet', w: 120, d: 60, h: 210, front: 50, x: 3, y: 4, turn: 1 }] };
  const got = decode(encode({ slug, pick, at: null }, planner), base, planner);
  assert.deepEqual(got.pick, pick);
});
test('높이가 없던 예전 주소도 열린다', () => {
  const base = basePick(planner), slug = planner.regions[0].slug, got = decode(`r=${slug}&mine=bed.100.200.0&more=my1.피아노.140.60.60&z=9999`, base, planner).pick;
  assert.deepEqual(got.mine.bed, { w: 100, d: 200, front: 0 });
  assert.equal(got.ceiling, planner.ceiling);
  const it = itemsFor(got, planner).find((i) => i.id === 'my1');
  assert.ok(it.h > 0 && it.rough);
});
