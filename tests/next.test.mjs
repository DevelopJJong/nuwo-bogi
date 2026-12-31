import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changed, picksOf } from '../src/lib/changed.ts';
import { planner, region } from '../src/lib/data.ts';
import { decode, encode } from '../src/lib/share.ts';
import { dimsOf, homeFrom, solveHome } from '../src/lib/home.ts';
import { haveIn, itemsFor, startOf, withHave } from '../src/lib/start.ts';

const { pick } = startOf(planner, region('seoul-gwanak'));

test('주소에 담은 방은 그대로 열린다', () => {
  const bed = planner.items.find((i) => i.key === 'bed'), other = bed.choices.findIndex((c, n) => c.place && n !== bed.first);
  const p = { ...pick, deposit: 3000, monthly: 70, shape: 'ell', own: { rooms: [{ w: 360, h: 300 }], living: { w: 300, h: 250 }, bath: { w: 180, h: 140 }, sink: 90 }, chosen: { ...pick.chosen, bed: other }, off: ['tv', 'washer'], extras: [planner.extras[0].key],
    mine: { desk: { w: 100, d: 55, front: 60 } }, more: [{ id: 'my1', name: '피아노', w: 140, d: 50, front: 60 }], fixed: [{ id: 'fix1', kind: 'closet', w: 90, d: 60, front: 50, x: 270, y: 0, turn: 0 }] };
  const at = solveHome(homeFrom(p.own), itemsFor(p, planner)).placed;
  const got = decode(`#${encode({ slug: 'seoul-mapo', pick: p, at }, planner)}&sent=1`, pick, planner);
  assert.equal(got.slug, 'seoul-mapo');
  assert.deepEqual(got.pick, p);
  assert.deepEqual(got.at.map((x) => [x.id, x.turn, Math.round(x.rect.x), Math.round(x.rect.y), x.rect.w, x.rect.h]), at.map((x) => [x.id, x.turn, Math.round(x.rect.x), Math.round(x.rect.y), x.rect.w, x.rect.h]));
});

test('이상한 주소는 처음 값으로 열고, 모르는 지역은 열지 않는다', () => {
  assert.equal(decode('', pick, planner), null);
  assert.equal(decode('#how', pick, planner), null);
  assert.equal(decode('#r=__proto__', pick, planner), null);
  const got = decode('#r=seoul-gwanak&d=7&m=abc&s=constructor&own=5x99999&off=bed_bed_x&add=__proto__&at=bed.9e9.1.7&k=9&mine=bed.5.5.5_x.50.50.0&more=my1.a.1.1.1_z.b.50.50.0&fix=fix1.closet.90.60.50.-1.0.0_fix2.__proto__.90.60.0.0.0.0', pick, planner);
  assert.deepEqual(got.pick, { ...withHave(pick, haveIn(1), planner), off: ['bed', 'washer'] });
  assert.equal(got.at, null);
});

test('투룸과 쓰리룸의 직접 잰 크기도 주소로 오간다', () => {
  for (const kind of [2, 3]) {
    const p = { ...pick, kind, own: dimsOf(kind, 'box', kind === 2 ? 42 : 60, planner.shares) };
    assert.deepEqual(decode(encode({ slug: 'busan-haeundae', pick: p, at: null }, planner), pick, planner).pick, p);
  }
});

test('순위에서 빠진 제품은 1위로 놓고 알려 준다', () => {
  const got = decode('#r=seoul-gwanak&c=bed.00000000&at=bed.1.1.0', pick, planner);
  assert.deepEqual([got.gone, got.pick.chosen, got.at], [['bed'], pick.chosen, null]);
});

test('새 주에 순위가 바뀐 것만 보여 준다', () => {
  const same = picksOf(pick.chosen, planner);
  assert.deepEqual(changed(null, planner), []);
  assert.deepEqual(changed(same, planner), []);
  const old = { week: '2026년 51주차', picks: { ...same.picks, bed: { ...same.picks.bed, rank: 3 }, tv: { id: 'x', name: '없는 TV', rank: 2 } } };
  assert.deepEqual(changed(old, planner).map((m) => [m.key, m.before, m.now]), [['bed', 3, same.picks.bed.rank], ['tv', 2, null]]);
});
