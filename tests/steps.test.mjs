// 월세가 한 칸 높은데 더 좁은 곳: 저장한 수가 쌍 목록과 맞는지, 해당 없는 곳에서는 줄이 나오지 않는지 본다
import test from 'node:test';
import assert from 'node:assert/strict';
import { readContracts } from '../scripts/lib/contracts.mjs';
import { REGIONS } from '../scripts/lib/regions.mjs';
import { stepPairs } from '../scripts/lib/steps.mjs';
import { planner, region, rent, rules, shownSteps, slugs } from '../src/lib/data.ts';
import { gapOf, isNewer, narrowerOf, spanText, stepFor, sureOf } from '../src/lib/steps.ts';
import { basePick } from '../src/lib/start.ts';

const { steps } = rent, mid = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return (s[Math.floor((n - 1) / 2)] + s[Math.floor(n / 2)]) / 2; };
const { rows } = await readContracts(), one = rows.filter((r) => r.area <= rules.homes[1].to_m2);

test('요약 숫자가 쌍 목록과 맞는다', () => {
  const narrow = narrowerOf(steps);
  assert.equal(steps.compared, steps.pairs.length);
  assert.equal(steps.narrower, narrow.length);
  assert.equal(steps.newer, narrow.filter(isNewer).length);
  assert.equal(steps.wider, steps.pairs.filter((p) => Math.round((p.high.median - p.low.median) * 100) / 100 >= steps.gap).length);
  assert.equal(steps.shown, sureOf(steps).length);
  assert.ok(steps.wider + steps.narrower <= steps.compared);
  for (let i = 1; i < narrow.length; i++) assert.ok(gapOf(narrow[i - 1]) >= gapOf(narrow[i]));
});
test('쌍마다 적은 값이 계약 목록과 같고, 다시 계산해도 똑같다', () => {
  const code = Object.fromEntries(REGIONS.map((g) => [g.slug, g.code])), near = (a, b) => assert.ok(Math.abs(a - b) < 0.0051, `${a} ${b}`);
  const by = Object.groupBy(one.filter((r) => r.deposit <= steps.deposit && r.rent > 0), (r) => r.code);
  for (const p of steps.pairs) {
    assert.equal(p.high.monthly - p.low.monthly, 10);
    for (const c of [p.low, p.high]) {
      const l = by[code[p.slug]].filter((r) => r.rent > c.monthly - 10 && r.rent <= c.monthly), same = {};
      for (const r of l) same[r.area] = (same[r.area] ?? 0) + 1;
      assert.equal(c.count, l.length); assert.ok(l.length >= steps.least); assert.ok(Math.max(...Object.values(same)) / l.length <= steps.same);
      near(c.median, mid(l.map((r) => r.area)));
      const years = Object.values(Object.groupBy(l.filter((r) => r.built), (r) => r.built)).map((x) => x.length);
      assert.equal(c.sameYear, Math.max(...years));
      assert.equal(c.built, Math.round(mid(l.map((r) => r.built).filter(Boolean))));
    }
  }
  assert.deepEqual(stepPairs(one, REGIONS), steps);
});
test('화면에는 다시 뽑아도 같은 방향이고 같은 해 건물에 몰리지 않은 쌍만 보인다', () => {
  assert.ok(shownSteps.length > 0 && shownSteps.length <= steps.narrower);
  for (const p of narrowerOf(steps)) {
    assert.ok(p.sure >= 0 && p.sure <= 1);
    const ok = p.sure > 0.95 && p.low.sameYear / p.low.count < 0.5;
    assert.equal(sureOf(steps).includes(p), ok, `${p.slug} ${p.high.monthly}`);
  }
  for (const p of steps.pairs) assert.equal(p.sure === undefined, !narrowerOf(steps).includes(p));
});
test('줄은 고른 동네와 월세가 쌍의 비싼 쪽일 때만 나온다', () => {
  const pick = basePick(planner), at = (slug, x = {}) => stepFor(region(slug).steps, planner.stepDeposit, { ...pick, deposit: planner.stepDeposit, ...x });
  const want = new Set(sureOf(steps).map((p) => `${p.slug} ${p.high.monthly}`)), got = new Set();
  for (const slug of slugs) for (const monthly of planner.rents) {
    const s = at(slug, { monthly });
    if (s) { got.add(`${slug} ${monthly}`); assert.equal(s.slug, slug); assert.equal(s.high.monthly, monthly); assert.ok(planner.rents.includes(s.low.monthly)); }
    else assert.ok(!want.has(`${slug} ${monthly}`) || !planner.rents.includes(monthly - 10), `${slug} ${monthly}`);
    // 보증금이 다르거나, 원룸이 아니거나, 직접 잰 방이면 나오지 않는다
    for (const x of [{ deposit: 500 }, { kind: 2 }, { kind: 3 }, { own: {} }]) assert.equal(at(slug, { monthly, ...x }), null);
  }
  for (const g of got) assert.ok(want.has(g), g);
  assert.ok(slugs.some((s) => !region(s).steps.length));
});
test('월세 칸을 뜻대로 적는다', () => { assert.equal(spanText(40), '30만 원 넘고 40만 원까지'); assert.equal(spanText(10), '10만 원까지'); });
