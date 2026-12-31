import test from 'node:test';
import assert from 'node:assert/strict';
import { living, planner, week } from '../src/lib/data.ts';
import { fitting, LIVING, LIVING_SLUGS } from '../src/lib/living.ts';

const room = { kind: 1, split: false, balcony: false, built: false, closet: false, on: ['bed', 'desk', 'wardrobe', 'washer', 'tv'], left: [] };
const slugs = (r) => fitting({ ...room, ...r }).map((a) => a.slug);

test('자취 준비 질문은 겹치지 않고, 결과가 있는 것만 화면에 나온다', () => {
  assert.equal(new Set(LIVING_SLUGS).size, LIVING_SLUGS.length);
  assert.ok(planner.livingCount >= 40, `${planner.livingCount}`);
  for (const s of living) for (const a of s.asks) {
    assert.ok(a.url.startsWith('https://www.genrank.com/ko-kr/q/') && a.text, a.slug);
    assert.ok(a.top.length && a.top.every((t) => t.mentions > 1 && t.mentions <= a.answers && !/[·—]/.test(t.name)), a.slug);
  }
  assert.ok(Object.keys(week.living).every((s) => LIVING_SLUGS.includes(s)));
});
test('못 놓은 살림과 방에 없는 것에 맞춰 고른다', () => {
  assert.equal(slugs({ left: ['sofa'] })[0], 'sofa-beds-for-guests');
  assert.ok(slugs({ on: ['bed'] }).includes('home-laundry-best-general-5'));
  assert.ok(!slugs({ on: ['bed'], built: true }).includes('home-laundry-best-general-5'));
  assert.ok(slugs({ balcony: true }).includes('home-storage-best-shelving-hanger'));
  assert.ok(slugs({ closet: true }).includes('closet-organizer-brands-maximizing-space'));
});
test('투룸과 쓰리룸에는 포장이사, 원룸에는 원룸 이사가 나온다', () => {
  const small = 'logistics-moving-transactional-small-moving', pack = 'logistics-moving-transactional-packing-moving';
  assert.ok(slugs({}).includes(small) && !slugs({}).includes(pack));
  for (const kind of [2, 3]) assert.ok(slugs({ kind }).includes(pack) && !slugs({ kind }).includes(small));
});
test('어느 방에서도 이어서 볼 것이 셋은 있다', () => {
  for (const kind of [1, 2, 3]) for (const on of [[], room.on]) assert.ok(fitting({ ...room, kind, on }).filter((a) => planner.living[a.slug]).length >= 3, `${kind} ${on}`);
  assert.ok(LIVING.every((s) => s.asks.length >= 5));
});
