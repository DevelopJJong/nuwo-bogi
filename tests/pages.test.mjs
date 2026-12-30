import test from 'node:test';
import assert from 'node:assert/strict';
import { items, pageSlugs, planner, region, rent, week } from '../src/lib/data.ts';
import { base, FEW, HOME, HOME_AT, paths, planHref, products, productsOf, regionIndex, still, storyOf } from '../src/lib/pages.ts';
import { decode } from '../src/lib/share.ts';
import { basePick, homeFor, itemsFor, startOf } from '../src/lib/start.ts';
import { solveHome } from '../src/lib/home.ts';

test('주소가 겹치지 않고, 지역마다 견줄 계약이 충분하다', () => {
  assert.equal(new Set(paths).size, paths.length);
  assert.ok(pageSlugs.length > 100, `${pageSlugs.length}`);
  for (const s of pageSlugs) { const { main } = storyOf(s); assert.ok(main && main.count >= FEW, s); }
  assert.equal(regionIndex.reduce((n, s) => n + s.list.length, 0), pageSlugs.length);
  assert.equal(new Set(regionIndex.map((s) => s.id)).size, regionIndex.length);
});
test('시도와 시군구 이름이 있고, 넓은 지역 값을 쓰면 그 이름을 적는다', () => {
  for (const [slug, g] of Object.entries(week.regions)) {
    assert.ok(g.name && g.sido && g.gu, slug);
    if (g.area) assert.ok(week.areas[g.area], slug);
  }
  for (const [slug, picks] of Object.entries(week.areas)) for (const p of Object.values(picks)) { assert.ok(p.categoryUrl.startsWith('https://www.genrank.com/ko-kr/c/') && p.categoryUrl.endsWith(`/r/${slug}`), slug); assert.ok(p.top.length <= 3); }
  assert.equal(region('busan-dongnae').wide, '부산'); assert.equal(region('seoul-gwanak').wide, null);
});
test('품목마다 견줄 제품이 있고 제품 주소가 첫 화면에서 열린다', () => {
  for (const i of items) assert.ok(productsOf(i.key).length >= 1, i.key);
  const start = basePick(planner);
  for (const p of products) {
    const got = decode(planHref('seoul-gwanak', { chosen: { ...start.chosen, [p.info.key]: p.index } }).slice(1), start, planner);
    assert.equal(got.pick.chosen[p.info.key], p.index, p.choice.name);
  }
});
test('시도끼리 견준 원룸 수를 더하면 전국 계약보다 많지 않다', () => {
  assert.equal(week.rent.sidos.length, 16);
  const sum = week.rent.sidos.reduce((n, s) => n + s.count, 0), { deposit, monthly } = week.rent.sidoBudget;
  assert.equal(sum, Object.values(rent.cells).reduce((n, c) => n + (c[`${deposit}-${monthly}`]?.[0][0] ?? 0), 0));
  assert.ok(sum <= week.rent.used);
});
test('페이지에 그리는 방은 살림을 겹치지 않게 놓는다', () => {
  for (const m2 of [9.9, 14.5]) { const s = still(m2); assert.equal(s.placed.length + s.left.length, s.items.length); }
});
test('첫 화면의 방은 살림이 남고, 권한 제품 하나로 바꾸면 다 들어간다', () => {
  const here = region(HOME), { view } = startOf(planner, here, HOME_AT), one = view.swaps.find((s) => s.changes.length === 1);
  assert.ok(view.left.length && one, `${HOME}에서 남은 살림 ${view.left}`);
  const after = { ...base, chosen: { ...base.chosen, ...Object.fromEntries(one.changes.map((c) => [c.key, c.to])) } };
  assert.deepEqual(solveHome(homeFor(here, after, planner).home, itemsFor(after, planner)).left, []);
  assert.ok(homeFor(here, base, planner).count >= FEW);
});
